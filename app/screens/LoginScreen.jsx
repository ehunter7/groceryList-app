import React from 'react'
import { Alert } from 'react-native'
import * as Yup from 'yup'
import { signInWithEmailAndPassword } from 'firebase/auth'

import { auth } from '../../firebase'
import AuthForm from '../components/AuthForm'

const validationSchema = Yup.object().shape({
  email: Yup.string().required().email().label('Email'),
  password: Yup.string().required().min(6).label('Password'),
})

function LoginScreen() {
  // App.js listens for the auth change and switches to the signed-in screens.
  const handleLogin = (userInfo) =>
    signInWithEmailAndPassword(auth, userInfo.email, userInfo.password).catch(() =>
      Alert.alert('Login failed', 'Check your email and password.'),
    )

  return (
    <AuthForm
      title="Welcome back"
      description="Sign in to see your family's recipes."
      submitTitle="Log in"
      validationSchema={validationSchema}
      onSubmit={handleLogin}
    />
  )
}

export default LoginScreen
