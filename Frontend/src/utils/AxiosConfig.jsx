import Cookies from 'js-cookie'

export const TOKEN_COOKIE = 'LovepetUserToken'

// Returns axios config with the Authorization header for the signed-in user.
// An expired token is removed and not sent.
export const Config = () => {
  let token = Cookies.get(TOKEN_COOKIE)
  if (token) {
    try {
      const decodedToken = JSON.parse(atob(token.split('.')[1]))
      if (Date.now() > decodedToken.exp * 1000) {
        Cookies.remove(TOKEN_COOKIE)
        token = undefined
      }
    } catch (e) {
      Cookies.remove(TOKEN_COOKIE)
      token = undefined
    }
  }
  return {
    headers: {
      Authorization: token ? `Bearer ${token}` : '',
    },
  }
}
