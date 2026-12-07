const fs=require("node:fs");
const mp="packages/web/src/components/message/MessageItem.tsx";
let ms=fs.readFileSync(mp,"utf8").split("\r\n").join("\n");
const anchor='      data-highlighted={isHighlighted ? "true" : undefined}';
if(ms.split(anchor).length-1!==1)throw new Error("MessageItem anchor mismatch");
ms=ms.replace(anchor,anchor+'\n      data-vip-owner={senderDisplayName === "星猫" ? "true" : undefined}');
fs.writeFileSync(mp,ms);

const cp="packages/web/src/index.css";
const css=`
/* 自建服：星猫专属高辨识度炫酷流光头像框 + 消息特效框 v2 */
@keyframes xmVipShift {
  0% { background-position: 0% 50%; }
  50% { background-position: 100% 50%; }
  100% { background-position: 0% 50%; }
}
@keyframes xmVipPulse {
  0%, 100% {
    box-shadow: 0 0 0 2px rgba(251,191,36,0.9), 0 4px 22px rgba(245,158,11,0.38), 0 0 28px rgba(56,189,248,0.28);
  }
  50% {
    box-shadow: 0 0 0 2.5px rgba(56,189,248,0.95), 0 6px 30px rgba(168,85,247,0.45), 0 0 36px rgba(251,191,36,0.38);
  }
}
@keyframes xmVipAvatarGlow {
  0%, 100% { box-shadow: 0 0 0 2.5px rgba(251,191,36,0.92), 0 0 14px rgba(251,191,36,0.65), 0 0 24px rgba(56,189,248,0.4); }
  50% { box-shadow: 0 0 0 2.5px rgba(56,189,248,0.95), 0 0 18px rgba(168,85,247,0.65), 0 0 28px rgba(251,191,36,0.45); }
}
@keyframes xmVipSweep {
  0% { transform: translateX(-120%) skewX(-20deg); opacity: 0; }
  20% { opacity: 0.45; }
  50% { transform: translateX(220%) skewX(-20deg); opacity: 0; }
  100% { transform: translateX(220%) skewX(-20deg); opacity: 0; }
}
[data-vip-owner="true"] {
  position: relative;
  overflow: visible !important;
  margin: 8px 6px !important;
  padding-top: 10px !important;
  padding-bottom: 10px !important;
  border-radius: 16px !important;
  background: linear-gradient(125deg, rgba(251,191,36,0.16), rgba(56,189,248,0.13), rgba(168,85,247,0.16), rgba(244,63,94,0.12)) !important;
  background-size: 260% 260% !important;
  animation: xmVipShift 4s ease infinite, xmVipPulse 3s ease-in-out infinite !important;
}
[data-vip-owner="true"]::before {
  content: "";
  position: absolute;
  inset: -2.5px;
  border-radius: 18px;
  padding: 2.5px;
  background: linear-gradient(110deg, #fbbf24, #22d3ee, #a855f7, #f43f5e, #fbbf24);
  background-size: 300% 300%;
  animation: xmVipShift 2.4s linear infinite;
  -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
  -webkit-mask-composite: xor;
  mask-composite: exclude;
  pointer-events: none;
}
[data-vip-owner="true"]::after {
  content: "✦ 老板 ✦";
  position: absolute;
  top: -10px;
  right: 14px;
  padding: 1px 9px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.6px;
  color: #fff;
  background: linear-gradient(90deg, #f59e0b, #ec4899, #6366f1);
  background-size: 200% 200%;
  animation: xmVipShift 2.5s linear infinite;
  box-shadow: 0 2px 10px rgba(245,158,11,0.55);
  pointer-events: none;
  z-index: 5;
}
[data-vip-owner="true"] [data-slot="avatar"],
[data-vip-owner="true"] [data-testid*="avatar"] {
  border-radius: 9999px !important;
  overflow: hidden !important;
  padding: 2px !important;
  background: linear-gradient(135deg, #f59e0b, #38bdf8, #a855f7) !important;
  animation: xmVipAvatarGlow 2.8s ease-in-out infinite !important;
}
[data-vip-owner="true"] [data-slot="avatar"] img,
[data-vip-owner="true"] [data-testid*="avatar"] img {
  border-radius: 9999px !important;
}
`;
fs.appendFileSync(cp,css);
console.log("vip-owner-fx v3 (clean round avatar + neon message frame) applied");
