import React, { useEffect } from 'react';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { supabase } from '../supabase';

export default function SplashScreen() {
  const navigation = useNavigation();

  useEffect(() => {
    const checkSession = async () => {
      // Simulate network/app loading delay
      const delay = new Promise(resolve => setTimeout(resolve, 2500)); 
      
      const { data: { session } } = await supabase.auth.getSession();
      
      await delay;

      if (session) {
          navigation.replace('Home');
      } else {
          navigation.replace('Login');
      }
    };

    checkSession();
  }, [navigation]);

  return (
    <View style={stylesSplash.container}>
      <Text style={stylesSplash.title}>MilestoneQuest</Text>
      <Text style={stylesSplash.tagline}>Track. Achieve. Celebrate.</Text>
      <ActivityIndicator size="large" color="#3498DB" style={stylesSplash.loader} />
    </View>
  );
}

const stylesSplash = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F7F9FC', // Soft blue/white background
  },
  title: {
    fontSize: 42, // Larger title
    fontWeight: '900', // Extra bold
    marginBottom: 10,
    color: '#3498DB', // Primary blue color
    textShadowColor: 'rgba(0, 0, 0, 0.05)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 5,
  },
  tagline: {
    fontSize: 18,
    color: '#7F8C8D', // Muted gray
    marginBottom: 30,
    fontStyle: 'italic',
    letterSpacing: 0.5,
  },
  loader: {
    marginTop: 20,
    transform: [{ scale: 1.2 }], // Slightly larger loader
  },
});