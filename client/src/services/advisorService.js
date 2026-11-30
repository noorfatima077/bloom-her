import api from './api';

export const askAdvisor = (question, history, useAi = false) =>
  api
    .post('/ai/advisor', {
      question,
      history,
      useAi,
      tzOffset: new Date().getTimezoneOffset(),
    })
    .then((res) => res.data);