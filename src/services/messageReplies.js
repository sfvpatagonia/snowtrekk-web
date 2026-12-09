import api from "@/api/axios";

async function getReplies(sourceType, sourceId) {
  try {
    const response = await api.get(`/message-replies/${sourceType}/${sourceId}`);
    return response.data;
  } catch (error) {
    return error.response?.data || { ok: false, message: "Network error" };
  }
}

async function sendReply(sourceType, sourceId, { body, subject } = {}) {
  try {
    const payload = { body };
    if (subject) payload.subject = subject;
    const response = await api.post(
      `/message-replies/${sourceType}/${sourceId}`,
      payload,
    );
    return response.data;
  } catch (error) {
    return error.response?.data || { ok: false, message: "Network error" };
  }
}

export default {
  getReplies,
  sendReply,
};
