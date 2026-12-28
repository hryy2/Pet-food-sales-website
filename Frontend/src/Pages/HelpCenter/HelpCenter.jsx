import './HelpCenter.css'
import { useState } from 'react'
import { FaChevronDown, FaChevronUp } from 'react-icons/fa'

const faqs = [
  {
    question: 'Which pets do you cater for?',
    answer:
      'Dogs and cats. We stock food, treats and toys for both; use the category buttons on the homepage to go straight to the right shelf.',
  },
  {
    question: 'How do I choose the right food for my pet?',
    answer:
      'Start with age: puppies and kittens, adults and seniors need different recipes. The product page lists the main ingredients and who the food is for. If your pet has a medical condition, ask your vet first.',
  },
  {
    question: 'Do you have grain-free food?',
    answer: 'Yes. Type "grain-free" in the search box to see the grain-free recipes for dogs and cats.',
  },
  {
    question: 'How long does pet food keep?',
    answer:
      'Most dry food keeps for 12 to 18 months unopened. Check the best-before date on the pack, and keep opened bags sealed in a cool, dry place.',
  },
  {
    question: 'My pet feels unwell after trying a new food. What should I do?',
    answer:
      'Stop feeding it and contact your vet. When you change foods, mix the new one in gradually over about a week.',
  },
  {
    question: 'Where do you deliver, and what does it cost?',
    answer:
      'Delivery is free throughout New Zealand. The cart shows the estimated delivery date before you place your order.',
  },
  {
    question: 'How can I pay?',
    answer: 'Orders are paid by cash on delivery. You do not need to enter any card details.',
  },
  {
    question: 'Where can I see my orders?',
    answer:
      'Open your profile and choose My Orders. You can also rate the products you have bought there.',
  },
]

const HelpCenter = () => {
  const [activeIndex, setActiveIndex] = useState(null)

  const toggleFAQ = (index) => {
    setActiveIndex(activeIndex === index ? null : index)
  }

  return (
    <div className="helpCenterContainer">
      <h2 className="helpTitle">Help Center</h2>
      <div className="faqList">
        {faqs.map((faq, index) => (
          <div className="faqItem" key={index}>
            <button
              type="button"
              className="faqQuestion"
              aria-expanded={activeIndex === index}
              onClick={() => toggleFAQ(index)}
            >
              <span>{faq.question}</span>
              {activeIndex === index ? <FaChevronUp aria-hidden="true" /> : <FaChevronDown aria-hidden="true" />}
            </button>
            {activeIndex === index && <div className="faqAnswer">{faq.answer}</div>}
          </div>
        ))}
      </div>
    </div>
  )
}

export default HelpCenter
