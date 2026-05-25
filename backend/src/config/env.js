import dotenv from 'dotenv';

dotenv.config();

const toNumber = (value, fallback) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: toNumber(process.env.PORT, 3000),
  databaseUrl: process.env.DATABASE_URL || '',
  mailFrom: process.env.MAIL_FROM || 'no-reply@cinema.local',
  smtpHost: process.env.SMTP_HOST || '',
  smtpPort: toNumber(process.env.SMTP_PORT, 587),
  smtpUser: process.env.SMTP_USER || '',
  smtpPass: process.env.SMTP_PASS || '',
  corsAllowedOrigins: (process.env.CORS_ALLOWED_ORIGINS || 'http://localhost:5173,http://localhost:5174,http://localhost:5175')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  storageBaseUrl: process.env.STORAGE_BASE_URL || 'http://localhost:9000/cinema-assets',
  minio: {
    endpoint: process.env.MINIO_ENDPOINT || 'localhost',
    port: toNumber(process.env.MINIO_PORT, 9000),
    useSsl: process.env.MINIO_USE_SSL === 'true',
    accessKey: process.env.MINIO_ACCESS_KEY || '',
    secretKey: process.env.MINIO_SECRET_KEY || '',
    bucketName: process.env.MINIO_BUCKET_NAME || 'cinema-assets',
  },
  momo: {
    partnerCode: process.env.MOMO_PARTNER_CODE || 'MOMO',
    accessKey: process.env.MOMO_ACCESS_KEY || '',
    secretKey: process.env.MOMO_SECRET_KEY || '',
    endpoint: process.env.MOMO_ENDPOINT || 'https://test-payment.momo.vn/v2/gateway/api/create',
    redirectUrl: process.env.MOMO_REDIRECT_URL || 'http://localhost:5175/checkout/momo/return',
    ipnUrl: process.env.MOMO_IPN_URL || 'http://localhost:3000/api/customer/thanh-toan/momo/ipn',
    requestType: process.env.MOMO_REQUEST_TYPE || 'captureWallet',
    lang: process.env.MOMO_LANG || 'vi',
  },
  zalopay: {
    appId: toNumber(process.env.ZALOPAY_APP_ID, 2553),
    key1: process.env.ZALOPAY_KEY1 || '',
    key2: process.env.ZALOPAY_KEY2 || '',
    createEndpoint: process.env.ZALOPAY_CREATE_ENDPOINT || 'https://sb-openapi.zalopay.vn/v2/create',
    queryEndpoint: process.env.ZALOPAY_QUERY_ENDPOINT || 'https://sb-openapi.zalopay.vn/v2/query',
    callbackUrl: process.env.ZALOPAY_CALLBACK_URL || 'http://localhost:3000/api/customer/thanh-toan/zalopay/callback',
    redirectUrl: process.env.ZALOPAY_REDIRECT_URL || 'http://localhost:5175/checkout/zalopay/return',
  },
  jwtAccessSecret: process.env.JWT_ACCESS_SECRET || 'cinema_access_secret_key_2024',
  jwtAccessExpire: process.env.JWT_ACCESS_EXPIRE || '1h',
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || 'cinema_refresh_secret_key_long_term',
  jwtRefreshExpire: process.env.JWT_REFRESH_EXPIRE || '7d',
};
