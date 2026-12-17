# StoriesLens 收款上线手册

## 国内微信双入口（服务号 + 小程序）

开发顺序：先让已认证服务号在现有手机网页中使用 JSAPI 支付，再让已认证小程序调用同一套 StoriesLens 订单和微信支付 API。两端分别有 AppID，均需与收款商户号绑定；不要复制作品库、价格表或付款后权益。JSAPI 与小程序支付共用微信支付的下单接口，但前端调起方式不同。普通手机浏览器中的微信 H5 支付是另一项产品权限和域名审核，不要在微信内置浏览器里用 H5 支付代替 JSAPI。

原有收款路径只有 Stripe 结账：`/api/family-book/checkout` 创建 Stripe Session，`/api/stripe/webhook` 验签后解锁 PDF；`/api/auth/wechat` 仍返回未实现。新增的微信支付代码还没有商户凭证和真机交易验证，所以页面不得显示“微信支付已开通”。

本地开发现已加入微信支付的服务端接点、服务号网页支付按钮和小程序私密书预览/电子版付款客户端；开关 `WECHAT_PAY_ENABLED=false` 时新付款入口保持关闭，既有订单的验签通知和查单仍可继续处理。小程序首版只接已有的私密班级书或家庭书，书的创建与 AI 逐页导读仍在现有网页完成。网页付款前会把未加水印的成书页保存为仅订单可读取的私密书源；公开预览继续使用带水印页面。`wechat-mini/project.config.json` 中的游客 AppID 仅供导入项目，发布前须换成获认证的真实小程序 AppID。真实收款仍需完成商户配置、域名审核和真机付款/退款验证，不能仅凭代码上线。

生产变量名称在 `.env.example`：`WECHAT_SERVICE_APP_ID`、`WECHAT_SERVICE_APP_SECRET`、`WECHAT_MINI_APP_ID`、`WECHAT_MINI_APP_SECRET`、`WECHAT_PAY_MCH_ID`、`WECHAT_PAY_CERT_SERIAL`、`WECHAT_PAY_PRIVATE_KEY`、`WECHAT_PAY_PUBLIC_KEY_ID`、`WECHAT_PAY_PUBLIC_KEY`、`WECHAT_PAY_API_V3_KEY`、`WECHAT_OAUTH_COOKIE_SECRET`。设置后仍保持 `WECHAT_PAY_ENABLED=false`，通过真机验收后才打开。不要在聊天里发密钥或私钥。

接入时按以下顺序完成，密钥只放服务器环境变量，不提交 Git：

1. 核实商户号、服务号和小程序的认证与绑定状态，并开通 JSAPI/小程序支付权限；配置服务号网页授权域名、JSAPI 支付授权目录和公网回调地址。
2. 服务端分别用公众号网页授权码、小程序 `wx.login` 临时代码向微信换取当前 AppID 的 `openid`；浏览器或小程序不得自行提交未经验证的 `openid` 作为付款身份。
3. 两端都先创建 StoriesLens 成人订单，金额仅从服务器的固定商品表读取；用对应 AppID 下单，返回短时有效的支付调起参数。
4. 下单 API 响应须验签，但预支付成功不能解锁内容。只有支付成功回调通过微信支付公钥验签和 APIv3 密钥解密，或查单响应通过验签，且商户号、AppID、订单号、金额、币种、交易状态均匹配，才解锁无水印 PDF。回调须幂等；用户返回页面时查单，全额退款后撤销此书的下载权益。电影点数尚未接入微信支付。
5. 在独立测试环境用真实小额订单分别走通服务号、小程序的成功、取消、重复通知、退款与 PDF 交付，再对家长开放。确认小程序交易类目及订单发货管理符合微信平台要求。未成年人只创作和预览，付款由成人完成。

微信官方文档：[JSAPI 接入准备](https://pay.wechatpay.cn/doc/v3/merchant/4015423216)、[小程序支付接入准备](https://pay.wechatpay.cn/doc/v3/merchant/4015459512)、[AppID 绑定](https://pay.wechatpay.cn/doc/v3/merchant/4013287246)、[APIv3 验签](https://pay.wechatpay.cn/doc/v3/merchant/4012365342)。

## 当前结论

首发采用 Stripe 官方 Checkout Sessions API，不在 StoriesLens 页面里处理银行卡信息。网站服务器为每位已登录的成人账户创建独立订单和 Stripe Checkout Session；正式环境只接受后台配置的固定 Stripe Price ID。只有 Stripe 官方 webhook 通过原始请求签名验证，且账户、套餐、固定价格、金额、币种、Stripe Customer 和运行模式全部匹配后，才自动发放额度。成功页本身永远不能发额度。

首发将自助产品保持为按项目付费，不做无限量订阅：

1. **Story Pass — $19，一次性**：孩子先免费写，家长看到成品预览后购买一个项目的完整制作与下载。
2. **Invited Co-creation Pack — $39，一次性**：一本私密共创故事、最多5位受邀家人或朋友、18次插图生成。
3. **Teacher Classroom Project — $79，一次性**：一个班级出版项目，最多收录30份学生作品。
4. **Guided Story Squad — $49 席位订金**：订金抵扣 $129 总价。确定开班日期和最低人数后，再收剩余 $80。

Movie Pack 暂时保留为完成故事后的加购，不放在第一个结账决策里。

## 为什么使用官方 Checkout API

- StoriesLens 不接触或保存银行卡资料，Stripe 托管收款页面、收据和符合条件的付款方式。
- 每笔 Checkout Session 都绑定内部订单号、成人账户、地区、套餐和精确金额。
- `checkout.session.completed` 与延迟支付成功通知只有通过 `Stripe-Signature` 原始请求验签后才履约。
- Stripe 重复发送同一个 event 或用户反复刷新成功页，都不会重复加额度。
- 第一次完成付款后保存 Stripe Customer ID，后续订单复用同一位成人客户；不保存卡号。
- 退款会按退款比例收回尚未使用的额度，已使用部分形成待人工处理的差额；争议发生时冻结本单剩余额度。

## Stripe 中需要创建的商品

### 1. Story Pass

- 商品名：`StoriesLens Story Pass`
- 类型：一次性付款
- 价格：`USD 19`
- 描述：`One finished story project: full Story Coach, 12 visual scene generations, illustrated layout, private library, and downloadable edition.`
- 收集：家长姓名、家长邮箱
- 不要收集：孩子真实姓名、生日、学校或其他不必要的儿童个人信息
- 成功页：正式域名上线后指向 `https://storieslens.com/payment-success.html?offer=story-pass`

### 2. Guided Story Squad deposit

- 商品名：`StoriesLens Guided Story Squad — Seat Deposit`
- 类型：一次性付款
- 价格：`USD 49`
- 描述：`Seat deposit applied to the $129 founding-cohort total. Remaining balance: $80 after the cohort date is confirmed.`
- 自定义字段（可选）：`Parent’s preferred session time`
- 成功页：`https://storieslens.com/payment-success.html?offer=guided-squad`
- 在实际启用前，把延期、最低开班人数及退款规则写进购买条款，并与页面承诺保持一致

### 3. Invited Co-creation Pack

- 商品名：`StoriesLens Invited Co-creation Pack`
- 类型：一次性付款
- 价格：`USD 39`
- 描述：`One private shared story project, up to 5 approved collaborators, 18 visual scene generations, creator credits, and revision history.`
- 成功页：`https://storieslens.com/payment-success.html?offer=cocreate-pack`

### 4. Teacher Classroom Project

- 商品名：`StoriesLens Teacher Classroom Project`
- 类型：一次性付款
- 价格：`USD 79`
- 描述：`One teacher-controlled publishing project for up to 30 student works, with a dated cover and digital class-book layout.`
- 成功页：`https://storieslens.com/payment-success.html?offer=teacher-classroom`

## 把官方 API 接入网站

在 Stripe Dashboard 的测试模式取得 Secret key，并创建 webhook endpoint：

`https://www.storieslens.com/api/stripe/webhook`

创建正式 webhook 时，把 endpoint 的 API version 设为与 Railway 的 `STRIPE_API_VERSION` 相同，并订阅以下事件：

- `checkout.session.completed`
- `checkout.session.async_payment_succeeded`
- `checkout.session.async_payment_failed`
- `checkout.session.expired`
- `charge.refunded`
- `charge.dispute.created`
- `charge.dispute.funds_withdrawn`
- `charge.dispute.closed`
- `charge.dispute.funds_reinstated`

然后把 Secret key 与 webhook signing secret 写入 Railway：

```text
STRIPE_SECRET_KEY=rk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
STRIPE_LIVE_MODE=false
STRIPE_API_BASE_URL=https://api.stripe.com
STRIPE_API_VERSION=2026-02-25.clover
STRIPE_PRICE_STORY_PASS=price_...
STRIPE_PRICE_COCREATE_PACK=price_...
STRIPE_PRICE_TEACHER_CLASSROOM=price_...
STRIPE_PRICE_GUIDED_SQUAD=price_...
STRIPE_PRICE_MOVIE_30=price_...
STRIPE_PRICE_MOVIE_60=price_...
```

六个 `STRIPE_PRICE_...` 值来自 Stripe Dashboard 中对应的一次性 Price。测试和正式模式的 Price ID 不通用；切换到 live key 时必须同时换成 live Price ID。正式模式若缺少所选商品的固定 Price ID，服务器会拒绝创建订单，不会退回临时价格。

优先使用具备 Checkout Sessions 所需最小权限的受限密钥（`rk_test_...` / `rk_live_...`），不要给网站使用账户级标准密钥。先保持 `STRIPE_LIVE_MODE=false` 跑完测试卡、重复 webhook、延迟付款、失败、取消、退款、争议和收据。正式开放时再同时切换到正式受限密钥、正式 webhook 的 `whsec_...`、正式 Price ID，并把 `STRIPE_LIVE_MODE=true`。不要把密钥、后台登录信息或真实付款数据提交进 Git。

## 上线收款前的硬门槛

- 写清交付物、交付时间、退款条件、取消条件和联系方式。
- 由家长或法定监护人完成购买；儿童不输入付款资料。
- 用 Stripe 测试模式完整跑通一次：成功、取消、失败、退款、收据。
- 确认你可以人工履行前 10 个订单，再开放真实付款。
- 确认 Railway 的持久化卷正常；订单、webhook 幂等记录、额度流水不能存入临时文件系统。
- 在 Stripe Dashboard 确认正式 Price 的币种与金额和代码一致：Story Pass `$19`、共创 `$39`、教师项目 `$79`、Story Squad 订金 `$49`、30 秒电影 `$39`、60 秒电影 `$69`。

## 最小成交实验

不要以注册数或口头喜欢为成功。14 天内向 20 位符合目标的家长展示同一个完整流程：

`孩子免费写出第一幕 → 家长看到带署名的成品预览 → $19 一次性购买`

判断标准：

- **5 位及以上真实付款**：保持价格，再优化完成率与转介绍。
- **2–4 位真实付款**：只改一个变量，优先改成果展示或交付承诺，不立刻降价。
- **少于 2 位真实付款**：暂停新增功能，访谈拒付原因，确认问题在目标人群、成果价值还是信任。

口头“愿意买”、点击按钮和填写表单都不是收入。只有已到账且未退款的付款才算验证。

## 下一阶段，而不是现在

- 10–20 个真实家庭完成 Story Pass 后，再测试 `$12/月 Creator` 或 `$20/月 Family`。
- 有稳定复购后再建设登录账户、项目权益、webhook 自动解锁与订阅管理。
- 学校端用现有学校做独立实验，不把 CCSS、教师管理和家庭购买同时塞进 To C 首页。

本手册是产品与经营设计，不替代你所在地的法律、税务或儿童隐私合规意见。
