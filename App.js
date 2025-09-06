import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import AdminApp from './admin_app/AdminApp';

export default function App() {
  return (
    <NavigationContainer>
      <AdminApp />
    </NavigationContainer>
  );
}
