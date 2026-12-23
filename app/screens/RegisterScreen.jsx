import React from 'react'
import { Alert } from 'react-native'
import * as Yup from 'yup'
import { createUserWithEmailAndPassword } from 'firebase/auth'

import { auth } from '../../firebase'
import AuthForm from '../components/AuthForm'

const validationSchema = Yup.object().shape({
  email: Yup.string().required().email().label('Email'),
  // Firebase rejects passwords shorter than 6 characters
  password: Yup.string().required().min(6).label('Password'),
})

const signUpErrors = {
  'auth/email-already-in-use': 'An account with this email already exists.',
  'auth/invalid-email': 'That email address is not valid.',
  'auth/weak-password': 'Choose a stronger password.',
}

function RegisterScreen() {
  // App.js creates the new user's family and signs them in once the account exists.
  const handleSignUp = (userInfo) =>
    createUserWithEmailAndPassword(auth, userInfo.email, userInfo.password).catch((error) =>
      Alert.alert('Registration failed', signUpErrors[error.code] ?? 'Please try again.'),
    )

  return (
    <AuthForm
      title="Create an account"
      description="Save recipes and share them with your family."
      submitTitle="Create account"
      validationSchema={validationSchema}
      onSubmit={handleSignUp}
    />
  )
}

export default RegisterScreen
