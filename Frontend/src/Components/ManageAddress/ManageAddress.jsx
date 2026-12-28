import './ManageAddress.css'
import React, { useState, useEffect } from 'react'
import { FaPlus } from 'react-icons/fa6'
import { useDispatch, useSelector } from 'react-redux'
import { toast } from 'react-toastify'
import { RiDeleteBin6Line } from 'react-icons/ri'
import AddressForm from '../AddressForm/AddressForm'
import { deleteAddress } from '../../services/Manage-Address/Manage-AddressAction'
import { userDetail } from '../../services/Authentication/authAction'

function ManageAddress() {
  const dispatch = useDispatch()
  useEffect(() => {
    dispatch(userDetail())
  }, [dispatch])
  const { userInformation } = useSelector((state) => state.auth)
  const [adding, setAdding] = useState(false)

  const removeAddress = async (id) => {
    const error = await dispatch(deleteAddress(id))
    dispatch(userDetail())
    if (error) {
      toast.error(error.response?.data?.message || 'Could not delete the address')
      return
    }
    toast.success('Address deleted')
  }

  const addresses = userInformation?.address || []

  return (
    <div className='manageAddress'>
      <h2 className='manageAddressHeading'>Manage Addresses</h2>
      {adding ? (
        <AddressForm
          onSaved={() => {
            setAdding(false)
            dispatch(userDetail())
          }}
          onCancel={() => setAdding(false)}
        />
      ) : (
        <button type='button' className='addNewAddressButton' onClick={() => setAdding(true)}>
          <FaPlus /> Add a new address
        </button>
      )}
      {userInformation && addresses.length === 0 && !adding && (
        <p className='manageAddressEmpty'>You have no saved addresses yet.</p>
      )}
      {addresses.map((item) => (
        <div key={item._id} className='addressBox'>
          <div>
            <p className='addressName'>{item.name}</p>
            <p className='addressDetail'>
              {[item.address, item.locality, item.city, item.state].filter(Boolean).join(', ')} {item.pincode}
            </p>
            <p className='addressDetail'>{item.mobile}</p>
          </div>
          <button
            type='button'
            className='dltIcon'
            aria-label={`Delete the address for ${item.name}`}
            onClick={() => removeAddress(item._id)}
          >
            <RiDeleteBin6Line />
          </button>
        </div>
      ))}
    </div>
  )
}

export default ManageAddress
