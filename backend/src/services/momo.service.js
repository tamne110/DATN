import crypto from 'crypto';
import { env } from '../config/env.js';
import { AppError } from '../utils/app-error.js';

const buildCreateSignature = ({ accessKey, amount, extraData, ipnUrl, orderId, orderInfo, partnerCode, redirectUrl, requestId, requestType }) => (
  `accessKey=${accessKey}&amount=${amount}&extraData=${extraData}&ipnUrl=${ipnUrl}&orderId=${orderId}&orderInfo=${orderInfo}&partnerCode=${partnerCode}&redirectUrl=${redirectUrl}&requestId=${requestId}&requestType=${requestType}`
);

const buildNotificationSignature = ({ accessKey, amount, extraData, message, orderId, orderInfo, orderType, partnerCode, payType, requestId, responseTime, resultCode, transId }) => (
  `accessKey=${accessKey}&amount=${amount}&extraData=${extraData}&message=${message}&orderId=${orderId}&orderInfo=${orderInfo}&orderType=${orderType}&partnerCode=${partnerCode}&payType=${payType}&requestId=${requestId}&responseTime=${responseTime}&resultCode=${resultCode}&transId=${transId}`
);

const sign = (rawSignature) => crypto.createHmac('sha256', env.momo.secretKey).update(rawSignature).digest('hex');

export const momoService = {
  createSignature(payload) {
    const rawSignature = buildCreateSignature(payload);
    return {
      rawSignature,
      signature: sign(rawSignature),
    };
  },

  verifyNotificationSignature(payload) {
    const rawSignature = buildNotificationSignature({
      accessKey: env.momo.accessKey,
      amount: payload.amount,
      extraData: payload.extraData || '',
      message: payload.message,
      orderId: payload.orderId,
      orderInfo: payload.orderInfo,
      orderType: payload.orderType,
      partnerCode: payload.partnerCode,
      payType: payload.payType,
      requestId: payload.requestId,
      responseTime: payload.responseTime,
      resultCode: payload.resultCode,
      transId: payload.transId,
    });

    return {
      rawSignature,
      valid: sign(rawSignature) === payload.signature,
    };
  },

  async createPayment({ orderId, requestId, orderInfo, amount, extraData = '' }) {
    if (!env.momo.accessKey || !env.momo.secretKey) {
      throw new AppError(500, 'MoMo credentials are missing');
    }

    const payloadForSignature = {
      accessKey: env.momo.accessKey,
      amount: String(amount),
      extraData,
      ipnUrl: env.momo.ipnUrl,
      orderId,
      orderInfo,
      partnerCode: env.momo.partnerCode,
      redirectUrl: env.momo.redirectUrl,
      requestId,
      requestType: env.momo.requestType,
    };

    const { rawSignature, signature } = this.createSignature(payloadForSignature);

    const requestBody = {
      partnerCode: env.momo.partnerCode,
      accessKey: env.momo.accessKey,
      requestId,
      amount: String(amount),
      orderId,
      orderInfo,
      redirectUrl: env.momo.redirectUrl,
      ipnUrl: env.momo.ipnUrl,
      extraData,
      requestType: env.momo.requestType,
      signature,
      lang: env.momo.lang,
    };

    const response = await fetch(env.momo.endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new AppError(response.status, data.message || 'MoMo request failed', data);
    }

    return {
      rawSignature,
      signature,
      requestBody,
      response: data,
    };
  },
};
