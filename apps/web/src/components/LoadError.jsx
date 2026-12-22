import { Button, EmptyState, MqAlertTriangle, MqRefresh } from '@mirqam/ui'
import { useErrorText, useI18n } from '../i18n/index.jsx'

/** Shown in place of a page's data when its first load failed, so a failure never reads as "nothing here". */
export default function LoadError({ error, onRetry }) {
  const { t } = useI18n()
  const errorText = useErrorText()
  return (
    <div role="alert">
      <EmptyState
        icon={MqAlertTriangle}
        title={t('common.loadFailed')}
        desc={errorText(error)}
        action={
          onRetry && (
            <Button variant="ghost" size="sm" onClick={onRetry}>
              <MqRefresh className="h-4 w-4" />
              {t('common.retry')}
            </Button>
          )
        }
      />
    </div>
  )
}
