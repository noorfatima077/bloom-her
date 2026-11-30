export default function getErrorMessage(error) {
  // The server sent a specific message (validation, wrong password, etc.)
  if (error?.response?.data?.message) return error.response.data.message;

  // The request never reached the server
  if (!error?.response) {
    return 'Cannot connect to the server. Please make sure the backend is running.';
  }

  // The server crashed while handling the request
  if (error.response.status >= 500) {
    return 'The server had a problem. Please try again in a moment.';
  }

  // Anything else: show the status code so we can find the cause
  return `Something went wrong (error ${error.response.status}). Please try again.`;
}