import { useMatch } from "react-router-dom";
import { useAuthStore } from "../../store/authStore";
import { useServerStore } from "../../store/serverStore";
import { TaskControlCenter } from "../task/controlCenter/TaskControlCenter";

// One host for task progress and decision cards across routes; switch accounts/servers atomically.
export function FloatingDecisions() {
  const user = useAuthStore((s) => s.user);
  const server = useServerStore((s) => s.current);
  const route = useMatch("/s/:serverSlug/*");
  if (!user || !server || server.slug !== route?.params.serverSlug) return null;
  return (
    <TaskControlCenter
      key={`${server.id}:${user.id}:${user.name}`}
      serverId={server.id}
      userId={user.id}
      handle={user.name}
    />
  );
}
