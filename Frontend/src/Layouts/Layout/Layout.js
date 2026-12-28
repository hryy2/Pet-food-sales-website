import Footer from '../Footer/Footer'
import Header from '../Header/Header'
import { Outlet } from 'react-router-dom'
const Layout = () => {
  return (
    <>
      <Header />
      <main className='min-h-[50vh]'>
        <Outlet />
      </main>
      <Footer />
    </>
  )
}
export default Layout
