# 勤怠管理システム

Next.js + PostgreSQL(Prisma)+ NextAuth によるフルスタックの勤怠管理システムです。

## 機能

- メール+パスワードによるログイン認証
- 出退勤の打刻
- 月ごとの勤怠履歴の閲覧
- 残業・休暇申請
- マネージャーによる承認・却下
- 月次レポート(自チーム / 全社)とCSV出力(給与連携用)
- マネージャーによる部下アカウントの発行・無効化

権限は2種類です。

- `EMPLOYEE`(社員): 打刻・履歴閲覧・申請ができます
- `MANAGER`(マネージャー): 上記に加えて、部下の承認・レポート閲覧・アカウント発行ができます

---

## 1. 事前準備

- Node.js 18以上
- PostgreSQLデータベース(推奨: [Neon](https://neon.tech) または [Supabase](https://supabase.com) の無料枠。数分でDATABASE_URLが発行されます)

## 2. ローカルでのセットアップ

```bash
npm install
cp .env.example .env
```

`.env` を開き、以下を設定してください。

```
DATABASE_URL="postgresql://..."       # NeonやSupabaseで発行されたURL
NEXTAUTH_SECRET="..."                  # `openssl rand -base64 32` で生成
NEXTAUTH_URL="http://localhost:3000"
SEED_MANAGER_EMAIL="admin@example.com"
SEED_MANAGER_PASSWORD="ChangeMe123!"
```

データベースにテーブルを作成し、最初のマネージャーアカウントを作成します。

```bash
npx prisma migrate dev --name init
npm run db:seed
```

ローカルで起動:

```bash
npm run dev
```

`http://localhost:3000` を開き、`.env` に設定したメール/パスワードでログインしてください。ログイン後、「メンバー管理」タブから部下(社員・他のマネージャー)のアカウントを発行できます。

## 3. 本番へのデプロイ(Vercelを推奨)

1. このプロジェクトをGitHubリポジトリにpushする
2. [Vercel](https://vercel.com) で「New Project」からそのリポジトリをインポート
3. Vercelの環境変数(Settings → Environment Variables)に `.env` と同じ内容を設定する
   - `NEXTAUTH_URL` は本番のURL(例: `https://your-app.vercel.app`)にする
4. データベースはVercelのMarketplaceから Neon/Supabase Postgres を追加するか、外部で発行したPostgresの `DATABASE_URL` を貼り付ける
5. デプロイ後、初回のみ以下をローカルから本番DBに向けて実行する(`.env` のDATABASE_URLを本番のものに切り替えて実行)

```bash
npx prisma migrate deploy
npm run db:seed
```

以降のスキーマ変更は `npx prisma migrate dev` → GitHubにpush → Vercelが自動で `prisma migrate deploy` 相当を実行、という流れにすると安全です(`postinstall` で `prisma generate` は自動実行されます)。

### 自社サーバー/AWS等に自前でホストする場合

`npm run build && npm run start` で起動できます(Node.jsサーバーとして常時起動)。Dockerでコンテナ化する場合は `next.config.mjs` に `output: "standalone"` を追加すると軽量なイメージを作れます。

## 4. 今後の拡張候補

- **Google Workspace SSOの追加**: `src/lib/auth.ts` の `providers` に `GoogleProvider` を追加するだけで導入できます。既存のメール+パスワード認証と共存可能です。
- **本人によるパスワード変更・パスワードリセット**: 現状はマネージャーが仮パスワードを発行する運用です。メール送信基盤(Resend, SendGrid等)を追加すればセルフサービス化できます。
- **給与システムとの直接連携**: 現状はCSV出力までです。連携先のAPI仕様が決まれば `src/app/api/report/csv/route.ts` を参考にAPI送信処理に置き換えられます。
- **監査ログ**: 誰がいつ承認したか等を別テーブルに記録する。

## 5. ディレクトリ構成

```
prisma/schema.prisma        データベース設計
prisma/seed.ts               初回マネージャーアカウント作成
src/lib/auth.ts              認証設定(NextAuth)
src/lib/prisma.ts            DBクライアント
src/lib/time.ts              日付・時刻計算
src/middleware.ts            未ログイン時のリダイレクト
src/app/login/               ログイン画面
src/app/(app)/               ログイン後の画面一式(打刻/履歴/申請/承認/レポート/メンバー管理)
src/app/(app)/actions.ts     データ更新処理(Server Actions)
src/app/api/report/csv/      CSV出力API
```

## 注意事項

このリポジトリは開発環境の都合上、`npm install` 時に Prisma のエンジンバイナリをダウンロードできない場合があります(社内ネットワークやプロキシ環境など)。その場合は通常のインターネット環境(自宅・オフィスのPC、Vercelのビルド環境)で `npm install` をやり直してください。
