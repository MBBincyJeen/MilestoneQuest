import React, { useState } from 'react';
import { View, Text, TextInput, Alert, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { supabase } from '../supabase';

// Helper to use custom buttons instead of standard <Button> for better styling
const CustomButton = ({ title, onPress, style, textStyle, disabled }) => (
  <TouchableOpacity 
    style={[stylesRegister.customButton, style, disabled && stylesRegister.disabledButton]} 
    onPress={onPress}
    disabled={disabled}
  >
    <Text style={[stylesRegister.customButtonText, textStyle]}>{title}</Text>
  </TouchableOpacity>
);

export default function RegisterScreen({ navigation }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);

  const signUp = async () => {
    if (!email.includes('@') || !email.includes('.')) {
      return Alert.alert('Invalid Email', 'Please enter a valid email address.');
    }
    if (password.length < 6) {
      return Alert.alert('Weak Password', 'Password should be at least 6 characters.');
    }
    setLoading(true);

    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
    });

    if (error) {
      Alert.alert('Sign-up error', error.message);
      setLoading(false);
      return;
    }

    if (!data.user) {
      Alert.alert('No user created', 'Signup did not succeed. Please check Supabase logs.');
      setLoading(false);
      return;
    }

    // Optional: create a profile in your 'profiles' table
    await supabase.from('profiles').upsert({ id: data.user.id, email: email.trim(), name: name.trim() });
    
    // Automatically sign in the user (Supabase sign up does this by default if no email verification is needed)
    // We can rely on the App.js auth state listener to navigate
    
    Alert.alert('Success!', 'Account created and logged in. Welcome to MilestoneQuest!');
    setLoading(false);
    // navigation.replace('Home'); // App.js listener handles this now
  };

  return (
    <View style={stylesRegister.container}>
      <Text style={stylesRegister.title}>Join MilestoneQuest</Text>
      <Text style={stylesRegister.subtitle}>Track your goals and crush them!</Text>
      
      <TextInput
        placeholder="Full Name (optional)"
        style={stylesRegister.input}
        value={name}
        onChangeText={setName}
      />
      <TextInput
        placeholder="Email Address"
        autoCapitalize="none"
        style={stylesRegister.input}
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
      />
      <TextInput
        placeholder="Password (min 6 chars)"
        secureTextEntry={true}
        style={stylesRegister.input}
        value={password}
        onChangeText={setPassword}
      />
      
      <CustomButton 
        title={loading ? 'Signing Up...' : 'Sign Up'} 
        onPress={signUp} 
        disabled={loading} 
        style={stylesRegister.primaryButton}
      />
      
      {loading && <ActivityIndicator size="small" color="#2ECC71" style={stylesRegister.loader} />}

      <View style={stylesRegister.spacer} />
      
      <CustomButton
        title="Already have an account? Login"
        onPress={() => navigation.navigate('Login')}
        disabled={loading}
        style={stylesRegister.secondaryButton}
        textStyle={stylesRegister.secondaryButtonText}
      />
    </View>
  );
}

const stylesRegister = StyleSheet.create({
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
    color: '#2C3E50' 
  },
  subtitle: {
    fontSize: 16,
    marginBottom: 30,
    textAlign: 'center',
    color: '#95A5A6',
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
  // Custom button styles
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
    backgroundColor: '#2ECC71', // Success Green
    shadowColor: '#2ECC71',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 5,
  },
  secondaryButton: {
    backgroundColor: 'transparent',
    paddingVertical: 13,
  },
  secondaryButtonText: {
    color: '#7F8C8D',
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  disabledButton: {
    opacity: 0.6,
  }
});