import api from "@/api/axios";

// Every call resolves to the backend body (plus the HTTP status) instead of
// throwing, same style as services/suggestions.js.
const fail = (error) => ({
  ok: false,
  message: "Network error",
  ...(error.response?.data || {}),
  status: error.response?.status,
});

async function call(request) {
  try {
    const response = await request();
    return { ...response.data, status: response.status };
  } catch (error) {
    return fail(error);
  }
}

const getAuthenticateOptions = () => call(() => api.post(`/auth/webauthn/authenticate/options`));
const verifyAuthentication = (response) =>
  call(() => api.post(`/auth/webauthn/authenticate/verify`, { response }));
const getRegisterOptions = () => call(() => api.post(`/auth/webauthn/register/options`));
const verifyRegistration = (response, nickname) =>
  call(() => api.post(`/auth/webauthn/register/verify`, { response, nickname }));
const getCredentials = () => call(() => api.get(`/auth/webauthn/credentials`));
const deleteCredential = (id) => call(() => api.delete(`/auth/webauthn/credentials/${id}`));

export default {
  getAuthenticateOptions,
  verifyAuthentication,
  getRegisterOptions,
  verifyRegistration,
  getCredentials,
  deleteCredential,
};
