export function ok(data, message = 'Success') {
  return { success: true, message, data };
}

export function fail(message) {
  return { success: false, message, data: null };
}
