# 支付图片目录

这个目录只保留说明文件，不提交真实收款二维码。

如果你启用 `PAYMENT_MODE=manual`，可以把自己的收款二维码放到本目录：

- 微信收款码：wechat-qr.png
- 支付宝收款码：alipay-qr.png

然后在环境变量中配置：

- `NEXT_PUBLIC_WECHAT_QR_URL=/payment/wechat-qr.png`
- `NEXT_PUBLIC_ALIPAY_QR_URL=/payment/alipay-qr.png`

也可以填写对象存储或 CDN 图片地址。

注意：`public/payment/*.png`、`*.jpg`、`*.jpeg`、`*.webp` 已被 `.gitignore` 和 `.dockerignore` 忽略，避免把个人或商家收款码发布到 GitHub。
