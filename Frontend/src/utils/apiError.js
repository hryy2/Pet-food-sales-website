// What the API answered, or a generic message when it could not be reached.
export const errorFrom = (err) => err.response?.data || { message: 'Network error, please try again' }
