from typing import Annotated, Optional
from fastapi import APIRouter, BackgroundTasks, Form, Depends, Request, Security, Query
from fastapi.responses import Response
from fastapi.security import OAuth2PasswordRequestForm
from pydantic import BaseModel, field_validator
from sqlmodel import select, func, column
from ..authentication import *
from ..models.committees import Committee, CommitteeMember
from ..models.user import *
from ..dependencies import Database
from ..permissions import *
from ..config import config
from ..time_utils import now
from ..mail import send_mail
from ..set_password import allow_reset_email, reset_cooldown_seconds, set_password_mail, user_for_set_password_token, MIN_PASSWORD_LENGTH, MAX_PASSWORD_BYTES

router = APIRouter(prefix="/auth")

@router.post("/login", response_model=Token) #, response_model_exclude_unset=True
async def login(
        form_data: Annotated[OAuth2PasswordRequestForm, Depends()],
        database: Database, response: Response) -> Token:
    
    username = form_data.username
    password = form_data.password
    query = select(User) \
        .where(func.lower(column("email")) == func.lower(username))
    user = (await database.exec(query)).first()
    
    if not user:
        return Response("Invalid username", 403)
    if not verify_password(password, user.password):
        return Response("Invalid password", 403)
    
    token = create_token(user)
    return Token(access_token=token, token_type="bearer")

@router.post("/logout")
async def logout():
    # Backend is stateless, so logging out is primarily a frontend action
    # => No need for calling this endpoint
    return {"detail": "Successfully logged out"}

@router.get("/current_user", response_model=UserExtendedResponse)
async def endpoint_current_user(user_context: Annotated[UserContext, Depends(get_current_user)]):
    return UserExtendedResponse.model_validate(user_context.user)


class ForgotPasswordRequest(BaseModel):
    email: str


class ResetPasswordRequest(BaseModel):
    token: str
    password: str

    @field_validator("password")
    @classmethod
    def password_policy(cls, password: str) -> str:
        if len(password) < MIN_PASSWORD_LENGTH:
            raise ValueError(f"Password must be at least {MIN_PASSWORD_LENGTH} characters")
        # bcrypt ignores everything after the first 72 bytes
        if len(password.encode()) > MAX_PASSWORD_BYTES:
            raise ValueError(f"Password can be at most {MAX_PASSWORD_BYTES} bytes")
        return password


@router.post("/forgot-password")
async def forgot_password(data: ForgotPasswordRequest, database: Database, background_tasks: BackgroundTasks):
    normalized_email = data.email.strip().lower()
    user = None
    if normalized_email:
        query = select(User).where(func.lower(func.trim(User.email)) == normalized_email)
        user = (await database.exec(query)).first()

    # Same answer, and (by sending in the background) about the same timing, whether or not
    # the account exists or is on cooldown, so this can't be used to find out who has an account.
    if user and allow_reset_email(user.email):
        background_tasks.add_task(send_mail, set_password_mail(user, "reset"))
    return {
        "detail": "If an account with this email address exists, we have sent it a link to set a new password.",
        "cooldown_seconds": max(0, int(reset_cooldown_seconds())),
    }


@router.post("/reset-password")
async def reset_password(data: ResetPasswordRequest, database: Database):
    user = await user_for_set_password_token(database, data.token)
    if not user:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, detail="This link is invalid, expired or has already been used.")

    user.password = hash_password(data.password)
    user.updated_at = now()

    database.add(user)
    await database.commit()
    return {"detail": "Password has been set."}

@router.get("/permissions", response_model=List[Ability])
async def get_permissions(database: Database, user_context: Annotated[UserContext, Depends(get_current_user)]):
    return await get_user_permissions(user_context.user, database)


# OLD CODE:
# @router.get("/permissions", response_model= list[Ability], response_model_exclude_none=True)
# async def permissions(request: Request, database: Database, user: Annotated[Optional[User], Depends(current_user)]):
#     everyone = [can('read', 'all'),
#                 can(['home', 'titleshow'], 'Page'),
#                 can(['game'], 'Page'),
#                 cannot('read', 'Page'),
#                 can('read', 'Page', {'public':True}),
#                 can(['perdag', 'month'], 'Agendaitem'),
#                 can(['frontpage', 'records'], 'Result'),
#                 can(['current', 'hide'], 'Announcement'),
#                 can('create', ['Contact']),
#                 cannot('read', 'Photoalbum'),
#                 can('read', 'Photoalbum', {'public': True}),
#                 cannot('read', ['User','Photo','Announcement', 'Kronometer', 'Subscription', 'Comment']),
#                 can(['read','display'], 'Kronometer', {'public':True}),
#                 cannot('see_email', 'Committee')]

#     abilities = [] + everyone

#     if user is not None:
#         abilities += [can('read', 'all'),
#                    can('read', 'Page'),
#                    can('see_email', 'Committee'),
#                    can('create', ['Photo','Newsitem','Agendaitem','Event','Result','Comment']),
#                    can(['archief','wedstrijden','new_result','create_result', 'icalendar', 'duplicate'], 'Agendaitem'),
#                    can(['read','create','update'], 'Photoalbum'),
#                    can(['create', 'update'], ['Subscription'], {'user_id': user.id}),
#                    can('display', 'Kronometer'),
#                    can('update', 'Agendaitem', {'user_id': user.id}),
#                    can(['update','editpassword'], 'User', {'id':user.id}),
#                    can('birthdays', 'User'),
#                    cannot('create', 'User')]

#         abilities += [can('destroy', 'Subscription', {'id':sub.id}) for sub in user.subscriptions if sub.agendaitem.is_before_deadline()]
        
#         if len(user.Committee_memberships) > 0:
#             abilities += [can('manage', 'Agendaitem', {'user_id': user.id})]           
#             abilities += [can('update', 'Agendaitem', {'Committee_id': cm.Committee_id}) for cm in user.Committee_memberships]
            
#             for cm in user.Committee_memberships:
#                 match cm.Committee.role:
#                     case "KRONOMETER_ADMIN":
#                         abilities += [can('kronometer_list', 'User'),
#                          can('manage', 'Kronometer')]
#                     case "RESULT_ADMIN":
#                         abilities += [can('manage', 'Result')]
#                     case "ADMIN":
#                         abilities += [can('manage', 'all'),
#                                       can(['update_mailinglists', 'update_announcements'], 'User'),
#                                       cannot('destroy', 'User')]
            
    
#     return abilities
