import { NavLink } from 'react-router-dom'
import { socialMedia } from '../../assets/ImportantData/socialMediaUrl'
import { pages } from '../../assets/ImportantData/pagesNameAndPath'

const Footer = () => {
  return (
    <footer className="bg-[#f5eeeb] text-[#333] py-12 px-6 md:px-20 border-t border-[#e0dcd8]">
      <div className="max-w-screen-xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-10">

        {/* Brand / About */}
        <div>
          <h2 className="text-2xl font-bold mb-4">Lovepet</h2>
          <p className="text-sm text-[#666] leading-relaxed">
            Food, treats and toys for dogs and cats, delivered across New Zealand.
          </p>
        </div>

        {/* Navigation */}
        <div>
          <h3 className="text-lg font-semibold mb-4">Quick Links</h3>
          <ul className="space-y-2">
            {pages.map((item, index) => (
              <li key={index}>
                <NavLink
                  to={item.route}
                  className="text-[#555] hover:text-black transition"
                >
                  {item.name}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>

        {/* About + source code */}
        <div>
          <h3 className="text-lg font-semibold mb-4">About</h3>
          <p className="text-sm text-[#555]">Auckland, New Zealand</p>
          <p className="text-sm text-[#555] mb-4">
            This is a portfolio project: the brands are made up and no real orders are shipped.
          </p>

          <div className="flex space-x-4 mt-2">
            {socialMedia.map((item, idx) => (
              <a
                key={idx}
                href={item.link}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={item.label}
                className="text-[#333] hover:text-[#000] text-xl transition"
              >
                {item.name}
              </a>
            ))}
          </div>
        </div>
      </div>

      <hr className="my-8 border-[#e0dcd8]" />

      <p className="text-center text-[#666] text-sm">
        &copy; {new Date().getFullYear()} Lovepet. Designed by Tilly.
      </p>
    </footer>
  )
}

export default Footer
