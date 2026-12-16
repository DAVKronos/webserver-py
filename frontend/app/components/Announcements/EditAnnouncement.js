  import React from 'react'
  import { useQuery, useQueryCache } from 'react-query'
  import { FormPageSkeleton } from '../Generic/Skeletons'
  import { useHistory } from 'react-router-dom'
  import EditObjectComponent from '../Generic/EditObjectComponent'
  import { getAnnouncement, updateAnnouncement } from './queries'
  import AnnouncementForm from './AnnouncementForm'
  import { useTranslation } from 'react-i18next'

  const EditAnnouncementWithData = (props) => {
    const id = parseInt(props.match.params.id)
    const { isLoading, isError, data, error } = useQuery(['announcements', id], getAnnouncement)
    if (isLoading) {
      return <FormPageSkeleton />
    }
    return data && <EditAnnouncement announcement={data} />
  }

  const EditAnnouncement = ({ announcement }) => {
    const queryCache = useQueryCache()
    const history = useHistory()
    const { t } = useTranslation('admin')
    const { id, title, content, url, photo_file_id, starts_at, ends_at } = announcement

    const editableFields = { title, content, url, photo_file_id, starts_at, ends_at }
    const onSuccess = (savedAnnouncement) => {
      queryCache.setQueryData(['announcements', savedAnnouncement.id], savedAnnouncement)
      queryCache.invalidateQueries(['announcements'], { exact: true })

      history.push('/admin/announcements')
    }

    return (
      <EditObjectComponent
        id={id}
        existingObject={editableFields}
        objectName='announcement'
        title={t('editHomepageBanner')}
        updateFunction={updateAnnouncement}
        onSuccess={onSuccess}
        pageLayout
        FormComponent={AnnouncementForm}
        formProps={{ currentImage: announcement.photo_file?.path }}
      />
    )
  }

  export default EditAnnouncementWithData
