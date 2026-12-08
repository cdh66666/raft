import { useIntl } from "react-intl";
import {
  dismissWebVersionPrompt,
  reloadOntoPublishedRelease,
  useWebVersionPromptStore,
} from "../../utils/webVersionCheck";
import { FloatingUpdateBanner } from "./FloatingUpdateBanner";

/** Show the release notice on desktop and mobile as soon as a new release is known. */
export function NewWebVersionBanner({ onReload = reloadOntoPublishedRelease }: { onReload?: () => void }) {
  const { formatMessage } = useIntl();
  const release = useWebVersionPromptStore((state) => state.release);
  const chunkStripShown = useWebVersionPromptStore((state) => state.chunkStripShown);
  if (!release || chunkStripShown) return null;
  return (
    <FloatingUpdateBanner
      message={formatMessage({ id: "app.update.newVersionAvailable" })}
      actionLabel={formatMessage({ id: "app.update.updateButton" })}
      onAction={onReload}
      onDismiss={dismissPrompt}
    />
  );
}

const dismissPrompt = () => dismissWebVersionPrompt();
