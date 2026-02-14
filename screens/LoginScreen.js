import React, { useState } from 'react';
import { View, Text, TextInput, Button, Alert, ActivityIndicator, StyleSheet, TouchableOpacity } from 'react-native';
import { supabase } from '../supabase';

const CustomButton = ({ title, onPress, style, textStyle, disabled }) => (
  <TouchableOpacity 
    style={[stylesLogin.customButton, style, disabled && stylesLogin.disabledButton]} 
    onPress={onPress}
    disabled={disabled}
  >
    <Text style={[stylesLogin.customButtonText, textStyle]}>{title}</Text>
  </TouchableOpacity>
);

export default function LoginScreen({ navigation }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const signIn = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      setLoading(false);

      if (error) {
        Alert.alert('Login Error', error.message);
        return;
      }

      if (data?.user) {
        console.log('✅ Logged in:', data.user.email);
        Alert.alert('Success', 'Logged in successfully!');
        navigation.navigate('Home'); // Navigate to HomeScreen
      } else {
        Alert.alert('Error', 'No user returned. Please try again.');
      }
    } catch (err) {
      setLoading(false);
      Alert.alert('Unexpected Error', err.message);
    }
  };

  return (
    <View style={stylesLogin.container}>
      <Text style={stylesLogin.title}>MilestoneQuest</Text>
      <Text style={stylesLogin.subtitle}>Login to continue your journey</Text>
      
      <TextInput
        placeholder="Email Address"
        autoCapitalize="none"
        style={stylesLogin.input}
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
      />
      <TextInput
        placeholder="Password"
        secureTextEntry={true}
        style={stylesLogin.input}
        value={password}
        onChangeText={setPassword}
      />
      
      <CustomButton 
        title={loading ? 'Logging in...' : 'Login'} 
        onPress={signIn} 
        disabled={loading} 
        style={stylesLogin.primaryButton}
      />
      
      {loading && <ActivityIndicator size="small" color="#3498DB" style={stylesLogin.loader} />}
      
      <View style={stylesLogin.spacer} />
      
      <CustomButton
        title="Create an Account"
        onPress={() => navigation.navigate('Register')}
        disabled={loading}
        style={stylesLogin.secondaryButton}
        textStyle={stylesLogin.secondaryButtonText}
      />
    </View>
  );
}

const stylesLogin = StyleSheet.create({
  container: { 
    flex: 1, 
    justifyContent: 'center', 
    padding: 30, 
    backgroundColor: '#F7F9FC' 
  },
  title: { 
    fontSize: 32, 
    fontWeight: '800', 
    marginBottom: 8, 
    textAlign: 'center', 
    color: '#34495E' 
  },
  subtitle: {
    fontSize: 16,
    marginBottom: 30,
    textAlign: 'center',
    color: '#7F8C8D',
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#BDC3C7',
    borderRadius: 10,
    padding: 15,
    marginBottom: 15,
    fontSize: 16,
    color: '#2C3E50',
  },
  spacer: {
    height: 15,
  },
  loader: {
    marginTop: 10,
  },
  customButton: {
    borderRadius: 10,
    paddingVertical: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  customButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: 'white',
  },
  primaryButton: {
    backgroundColor: '#3498DB',
    shadowColor: '#3498DB',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 5,
  },
  secondaryButton: {
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: '#BDC3C7',
    paddingVertical: 13,
  },
  secondaryButtonText: {
    color: '#7F8C8D',
    fontWeight: '600',
  },
  disabledButton: {
    opacity: 0.6,
  }
});
