import { useMemo, useState } from "react";
import { Input } from "@botiverse/raft-ui";
import "./taskProjects.css";

/** Public repos under github.com/cdh66666, newest activity first. No images, no task attachments. */
const REPOS: { name: string; url: string; note: string }[] = [
  { name: "raft", url: "https://github.com/cdh66666/raft", note: "自建 Raft" },
  { name: "solar-fan-mist-hat", url: "https://github.com/cdh66666/solar-fan-mist-hat", note: "太阳能风扇加湿帽" },
  { name: "r7i-drone", url: "https://github.com/cdh66666/r7i-drone", note: "星猫无人机 R7i" },
  { name: "focus-phone-lockbox", url: "https://github.com/cdh66666/focus-phone-lockbox", note: "倒计时手机锁盒" },
  { name: "uv-nail-vision-lamp", url: "https://github.com/cdh66666/uv-nail-vision-lamp", note: "视觉定位美甲照射台" },
  { name: "maglev-pad", url: "https://github.com/cdh66666/maglev-pad", note: "可编程桌面磁悬浮台" },
  { name: "xgoduck", url: "https://github.com/cdh66666/xgoduck", note: "小鸭子 XGO Duck" },
  { name: "donghao-site", url: "https://github.com/cdh66666/donghao-site", note: "工作室官网" },
  { name: "xinxian-relax-piano", url: "https://github.com/cdh66666/xinxian-relax-piano", note: "心弦放松钢琴" },
  { name: "agent-mcp-setup", url: "https://github.com/cdh66666/agent-mcp-setup", note: "Agent 本机操控安装" },
  { name: "xgoduck-walk", url: "https://github.com/cdh66666/xgoduck-walk", note: "小鸭子行走训练" },
  { name: "Cable_driven_massage", url: "https://github.com/cdh66666/Cable_driven_massage", note: "绳驱按摩设备" },
  { name: "mini-drone", url: "https://github.com/cdh66666/mini-drone", note: "自制微型四轴" },
  { name: "piano-glove", url: "https://github.com/cdh66666/piano-glove", note: "钢琴手套" },
  { name: "robot-rl-academy", url: "https://github.com/cdh66666/robot-rl-academy", note: "机器人强化学习入门" },
  { name: "auto-click", url: "https://github.com/cdh66666/auto-click", note: "截图找按钮自动点击" },
  { name: "claude-desktop-switcher", url: "https://github.com/cdh66666/claude-desktop-switcher", note: "Claude 桌面多账号切换" },
  { name: "xgoduck-debug", url: "https://github.com/cdh66666/xgoduck-debug", note: "小鸭子调试网页" },
  { name: "xgoduck_rl", url: "https://github.com/cdh66666/xgoduck_rl", note: "小鸭子强化学习" },
  { name: "dual-esp32-motor-force-feedback", url: "https://github.com/cdh66666/dual-esp32-motor-force-feedback", note: "双 ESP32 力反馈" },
  { name: "dual-n20-pot-motor-driver", url: "https://github.com/cdh66666/dual-n20-pot-motor-driver", note: "N20 电位器电机闭环" },
  { name: "waveshare-esp32-sts-direct", url: "https://github.com/cdh66666/waveshare-esp32-sts-direct", note: "曲面二轴绳驱" },
  { name: "smart-pet-wifi-controller", url: "https://github.com/cdh66666/smart-pet-wifi-controller", note: "Wi-Fi 宠物四足" },
  { name: "qmini-training-lab", url: "https://github.com/cdh66666/qmini-training-lab", note: "Qmini 训练实验" },
  { name: "wanxiang-skills", url: "https://github.com/cdh66666/wanxiang-skills", note: "可复用 Skills" },
  { name: "snail-egg-detector", url: "https://github.com/cdh66666/snail-egg-detector", note: "福寿螺卵识别" },
  { name: "Bus_Servo_Driver", url: "https://github.com/cdh66666/Bus_Servo_Driver", note: "总线舵机驱动板" },
  { name: "bionic_dinosaur", url: "https://github.com/cdh66666/bionic_dinosaur", note: "仿生恐龙" },
  { name: "mimiclaw", url: "https://github.com/cdh66666/mimiclaw", note: "MimiClaw" },
  { name: "AI_esp32", url: "https://github.com/cdh66666/AI_esp32", note: "ESP32 智能设备" },
  { name: "ToF_Wireless_Mic", url: "https://github.com/cdh66666/ToF_Wireless_Mic", note: "ToF 无线麦克风" },
  { name: "echo_cdh", url: "https://github.com/cdh66666/echo_cdh", note: "机器猫资料" },
  { name: "xiaozhi-esp32", url: "https://github.com/cdh66666/xiaozhi-esp32", note: "小智聊天机器人" },
  { name: "cdh", url: "https://github.com/cdh66666/cdh", note: "" },
  { name: "Deep_RL_Control", url: "https://github.com/cdh66666/Deep_RL_Control", note: "" },
  { name: "Solidworks_cdh", url: "https://github.com/cdh66666/Solidworks_cdh", note: "星猫建模" },
  { name: "us_power_simulink", url: "https://github.com/cdh66666/us_power_simulink", note: "超声电源仿真" },
  { name: "Starcat_FOC", url: "https://github.com/cdh66666/Starcat_FOC", note: "无刷 FOC 驱动器" },
  { name: "four_feet_control", url: "https://github.com/cdh66666/four_feet_control", note: "四足机器人控制器" },
];

export function ProjectReposPage() {
  const [query, setQuery] = useState("");
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return REPOS;
    return REPOS.filter(repo => `${repo.name} ${repo.note}`.toLowerCase().includes(q));
  }, [query]);
  return (
    <section className="raft-task-projects" aria-label="项目" data-testid="project-repos">
      <header className="rtp-header">
        <div>
          <h3>项目</h3>
          <p>点开就是 GitHub 仓库，资料和下载都在仓库里。</p>
        </div>
        <Input type="search" aria-label="搜索仓库" placeholder="搜索仓库" autoComplete="off" value={query} onChange={event => setQuery(event.target.value)} />
      </header>
      {shown.length === 0
        ? <p className="rtp-note" role="status">没有匹配的仓库。</p>
        : <ul className="rtp-list">
          {shown.map(repo => (
            <li key={repo.name} className="rtp-row">
              <a className="rtp-repo" href={repo.url} target="_blank" rel="noreferrer">
                <strong>{repo.note || repo.name}</strong>
                {repo.note ? <small>{repo.name}</small> : null}
              </a>
            </li>
          ))}
        </ul>}
      <p className="rtp-note"><a href="https://github.com/cdh66666?tab=repositories" target="_blank" rel="noreferrer">在 GitHub 看全部仓库</a></p>
    </section>
  );
}
