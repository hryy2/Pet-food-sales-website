import React, { useState } from 'react'
import { FaRegEdit } from 'react-icons/fa'
import { useSelector, useDispatch } from 'react-redux'
import { toast } from 'react-toastify'
import { userDetail, userDetailUpdate } from '../../services/Authentication/authAction'
import Button from '../Button/Button'
import './MyAccount.css'

const GENDERS = [
  ['male', 'Male'],
  ['female', 'Female'],
  ['preferNotToSay', 'Prefer not to say'],
]

// Only real dates: empty, or the "Invalid date" text older versions saved, is no date.
const dateValue = (value) => (/^\d{4}-\d{2}-\d{2}/.test(value || '') ? value.slice(0, 10) : '')

const detailsOf = (user) => ({
  firstName: user?.firstName || '',
  lastName: user?.lastName || '',
  mobile: user?.mobile || '',
  email: user?.email || '',
  dateOfBirth: dateValue(user?.dateOfBirth),
  gender: user?.gender || '',
})

const MyAccount = () => {
  const dispatch = useDispatch()
  const { userInformation } = useSelector((state) => state.auth)
  // null while only viewing; a copy of the details while editing
  const [draft, setDraft] = useState(null)
  const [busy, setBusy] = useState(false)
  const editing = draft !== null
  const values = draft || detailsOf(userInformation)

  const field = (name) => ({
    id: `account-${name}`,
    value: values[name],
    readOnly: !editing,
    onChange: (e) => setDraft((previous) => ({ ...previous, [name]: e.target.value })),
  })

  const save = async (event) => {
    event.preventDefault()
    if (!editing || busy) return
    setBusy(true)
    const failure = await dispatch(
      userDetailUpdate({ ...draft, dateOfBirth: draft.dateOfBirth || null, gender: draft.gender || null })
    )
    if (failure) {
      setBusy(false)
      toast.error(failure.message || 'Could not save your details')
      return
    }
    await dispatch(userDetail())
    setBusy(false)
    setDraft(null)
    toast.success('Your details have been updated')
  }

  return (
    <form className='myAccount' onSubmit={save}>
      <div className='myAccountHeader'>
        <h2 className='accountHeading'>Personal Information</h2>
        {!editing && (
          <button type='button' className='myAccountEdit' onClick={() => setDraft(values)}>
            <FaRegEdit /> Edit profile
          </button>
        )}
      </div>
      <div className='myAccountGrid'>
        <div className='myAccountField'>
          <label htmlFor='account-firstName'>First name</label>
          <input type='text' required autoComplete='given-name' {...field('firstName')} />
        </div>
        <div className='myAccountField'>
          <label htmlFor='account-lastName'>Last name</label>
          <input type='text' required autoComplete='family-name' {...field('lastName')} />
        </div>
        <div className='myAccountField'>
          <label htmlFor='account-mobile'>Phone number</label>
          <input type='tel' required autoComplete='tel' {...field('mobile')} />
        </div>
        <div className='myAccountField'>
          <label htmlFor='account-email'>Email</label>
          <input type='email' required autoComplete='email' {...field('email')} />
        </div>
        <div className='myAccountField'>
          <label htmlFor='account-dateOfBirth'>Date of birth</label>
          {editing ? (
            <input type='date' max={new Date().toISOString().slice(0, 10)} {...field('dateOfBirth')} />
          ) : (
            <input type='text' id='account-dateOfBirth' readOnly value={values.dateOfBirth || 'Not set'} />
          )}
        </div>
        <fieldset className='myAccountField'>
          <legend>Gender</legend>
          <div className='myAccountOptions'>
            {GENDERS.map(([value, label]) => (
              <label key={value}>
                <input
                  type='radio'
                  name='gender'
                  value={value}
                  checked={values.gender === value}
                  disabled={!editing}
                  onChange={() => setDraft((previous) => ({ ...previous, gender: value }))}
                />
                {label}
              </label>
            ))}
          </div>
        </fieldset>
      </div>
      {editing && (
        <div className='myAccountActions'>
          <Button type='submit' widthButton='180px' title={busy ? 'Saving…' : 'Save Information'} disabled={busy} />
          <button type='button' className='myAccountEdit' onClick={() => setDraft(null)}>
            Cancel
          </button>
        </div>
      )}
    </form>
  )
}

export default MyAccount
