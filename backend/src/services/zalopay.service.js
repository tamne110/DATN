import crypto from 'crypto';

import { env } from '../config/env.js';
import { AppError } from '../utils/app-error.js';

export const zalopayService = {
  createPayment({ app_trans_id, app_user, amount, item = '[]', embed_data = '{}', description }) {
    const config = env.zalopay;
    const app_time = Date.now();
    
    const data = [
      config.appId,
      app_trans_id,
      app_user,
      amount,
      app_time,
      embed_data,
      item
    ].join('|');

    const mac = crypto.createHmac('sha256', config.key1)
      .update(data)
      .digest('hex');

    const body = {
      app_id: config.appId,
      app_trans_id,
      app_user,
      app_time,
      item,
      embed_data,
      amount,
      description,
      bank_code: '',
      mac,
      callback_url: config.callbackUrl
    };

    return body;
  },

  async requestCreateOrder(orderPayload) {
    const response = await fetch(env.zalopay.createEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(orderPayload)
    });

    const result = await response.json();
    if (result.return_code !== 1) {
      throw new AppError(400, result.return_message || 'ZaloPay order creation failed', result);
    }
    return result;
  },

  verifyCallback(data, requestMac) {
    const mac = crypto.createHmac('sha256', env.zalopay.key2)
      .update(data)
      .digest('hex');
    return mac === requestMac;
  }
};
