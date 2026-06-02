import { LegalPage } from "@/components/legal-page";

export default function SecurityPage() {
  return (
    <LegalPage
      title="数据安全说明"
      sections={[
        ["API Key 加密说明", "第一版不要求填写 API Key；未来保存 API Key 时必须使用服务端加密字段、密钥轮换和最小权限。"],
        ["不明文保存敏感信息", "敏感凭证不会明文落库或写入日志，前端只展示必要脱敏信息。"],
        ["用户可随时删除数据", "个人用户可删除自己的 AI 工具记录、账单截图和导出数据。"],
        ["数据备份", "SaaS 模式预留 PostgreSQL 每日备份、对象存储备份和恢复演练说明。"],
        ["权限隔离", "所有查询必须带 user_id 或 team_id 条件，团队 viewer 只读，member 只能管理自己创建的数据。"],
        ["操作日志", "登录、创建订单、审核订单、修改套餐、删除工具、导出数据、修改团队成员都会记录审计日志。"]
      ]}
    />
  );
}
