import './AddressForm.css'
import React, { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { toast } from 'react-toastify'
import Button from '../Button/Button'
import { addAddress } from '../../services/Manage-Address/Manage-AddressAction'
import { nzRegions } from '../../assets/ImportantData/nzRegions'

const emptyAddress = {
  name: '',
  mobile: '',
  address: '',
  locality: '',
  city: '',
  state: '',
  pincode: '',
}

const PHONE_PATTERN = '[0-9 +]{8,15}'

// The field names are the ones the API stores; the labels are what New
// Zealand shoppers expect (locality = suburb, state = region, pincode = postcode).
function AddressForm({ onSaved, onCancel }) {
  const dispatch = useDispatch()
  const saving = useSelector((state) => state.Address.loading)
  const [values, setValues] = useState(emptyAddress)

  const field = (name) => ({
    id: `address-${name}`,
    name,
    value: values[name],
    required: true,
    onChange: (e) => setValues((previous) => ({ ...previous, [name]: e.target.value })),
  })

  const save = async (event) => {
    event.preventDefault()
    if (saving) return
    const trimmed = Object.fromEntries(
      Object.entries(values).map(([name, value]) => [name, value.trim()])
    )
    if (Object.values(trimmed).some((value) => value === '')) {
      toast.error('Please fill in every field')
      return
    }
    const error = await dispatch(addAddress(trimmed))
    if (error) {
      toast.error(error.response?.data?.message || 'Could not save the address')
      return
    }
    toast.success('Address saved')
    setValues(emptyAddress)
    onSaved?.()
  }

  return (
    <form className='addressForm' onSubmit={save}>
      <h3 className='addressFormHeading'>Add a new address</h3>
      <div className='addressField'>
        <label htmlFor='address-name'>Full name</label>
        <input type='text' autoComplete='name' {...field('name')} />
      </div>
      <div className='addressField'>
        <label htmlFor='address-mobile'>Phone number</label>
        <input
          type='tel'
          autoComplete='tel'
          placeholder='021 123 4567'
          pattern={PHONE_PATTERN}
          title='A phone number with 8 to 15 digits'
          {...field('mobile')}
        />
      </div>
      <div className='addressField addressFieldWide'>
        <label htmlFor='address-address'>Street address</label>
        <input type='text' autoComplete='street-address' {...field('address')} />
      </div>
      <div className='addressField'>
        <label htmlFor='address-locality'>Suburb</label>
        <input type='text' autoComplete='address-level3' {...field('locality')} />
      </div>
      <div className='addressField'>
        <label htmlFor='address-city'>Town or city</label>
        <input type='text' autoComplete='address-level2' {...field('city')} />
      </div>
      <div className='addressField'>
        <label htmlFor='address-state'>Region</label>
        <select autoComplete='address-level1' {...field('state')}>
          <option value=''>Select region</option>
          {nzRegions.map((region) => (
            <option key={region} value={region}>
              {region}
            </option>
          ))}
        </select>
      </div>
      <div className='addressField'>
        <label htmlFor='address-pincode'>Postcode</label>
        <input
          type='text'
          inputMode='numeric'
          autoComplete='postal-code'
          pattern='[0-9]{4}'
          title='A four-digit postcode'
          maxLength={4}
          {...field('pincode')}
        />
      </div>
      <div className='addressFormActions'>
        <Button type='submit' widthButton='140px' title={saving ? 'Saving…' : 'Save address'} disabled={saving} />
        {onCancel && (
          <button type='button' className='addressFormCancel' onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  )
}

export default AddressForm
