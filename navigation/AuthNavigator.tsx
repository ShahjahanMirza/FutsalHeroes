import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import SignIn from '../app/auth/signin';
import SignUp from '../app/auth/signup';

const Stack = createStackNavigator();

export default function AuthNavigator() {
  return (
    <Stack.Navigator 
      initialRouteName="SignIn"
      screenOptions={{ headerShown: false }}
    >
      <Stack.Screen name="SignIn" component={SignIn} />
      <Stack.Screen name="SignUp" component={SignUp} />
    </Stack.Navigator>
  );
}