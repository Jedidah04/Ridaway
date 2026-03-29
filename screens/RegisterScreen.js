import { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, Alert, ActivityIndicator, ScrollView,
  KeyboardAvoidingView, Platform,
} from 'react-native';
import CountryPicker from 'react-native-country-picker-modal';
import { supabase } from '../lib/supabase';

const passwordCriteria = [
  { label: 'At least 8 characters', test: (p) => p.length >= 8 },
  { label: 'Lowercase letter (a-z)', test: (p) => /[a-z]/.test(p) },
  { label: 'Uppercase letter (A-Z)', test: (p) => /[A-Z]/.test(p) },
  { label: 'Number (0-9)', test: (p) => /[0-9]/.test(p) },
  { label: 'Special character (!@#$%^&*)', test: (p) => /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(p) },
  { label: 'No more than 2 identical characters in a row', test: (p) => !/(.)\1\1/.test(p) },
];

const isValidEmail = (email) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

export default function RegisterScreen({ navigation }) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [emailTouched, setEmailTouched] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [phone, setPhone] = useState('');
  const [countryCode, setCountryCode] = useState('US');
  const [callingCode, setCallingCode] = useState('1');
  const [showPicker, setShowPicker] = useState(false);
  const [loading, setLoading] = useState(false);

  const passwordsMatch = password === confirmPassword;
  const emailValid = isValidEmail(email);

  const handleRegister = async () => {
    if (!fullName || !email || !password || !phone || !confirmPassword) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    if (!emailValid) {
      Alert.alert('Invalid Email', 'Please enter a valid email address (e.g. name@example.com)');
      return;
    }

    if (!passwordsMatch) {
      Alert.alert('Error', 'Passwords do not match');
      return;
    }

    const fullPhone = `+${callingCode}${phone}`;
    setLoading(true);

    const { error: otpError } = await supabase.auth.signInWithOtp({ phone: fullPhone });
    setLoading(false);

    if (otpError) {
      Alert.alert('Error', otpError.message);
      return;
    }

    navigation.navigate('OTP', { fullName, email, password, phone: fullPhone });
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: '#0f0f0f' }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>Ridaway</Text>
        <Text style={styles.subtitle}>Create your rider account</Text>

        {/* Full Name */}
        <TextInput
          style={styles.input}
          placeholder="Full Name"
          placeholderTextColor="#999"
          value={fullName}
          onChangeText={setFullName}
        />

        {/* Email */}
        <TextInput
          style={[
            styles.input,
            emailTouched && email.length > 0 && !emailValid && styles.inputError,
          ]}
          placeholder="Email"
          placeholderTextColor="#999"
          value={email}
          onChangeText={setEmail}
          onBlur={() => setEmailTouched(true)}
          keyboardType="email-address"
          autoCapitalize="none"
        />
        {emailTouched && email.length > 0 && !emailValid && (
          <Text style={styles.errorHint}>⚠ Enter a valid email (e.g. name@example.com)</Text>
        )}

        {/* Password */}
        <View style={styles.passwordWrapper}>
          <TextInput
            style={styles.passwordInput}
            placeholder="Password"
            placeholderTextColor="#999"
            value={password}
            onChangeText={setPassword}
            secureTextEntry={!showPassword}
          />
          <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.eyeButton}>
            <Text style={styles.eyeText}>{showPassword ? '🙈' : '👁️'}</Text>
          </TouchableOpacity>
        </View>

        {/* Password Criteria — informational only, never blocks user */}
        {password.length > 0 && (
          <View style={styles.criteriaBox}>
            <Text style={styles.criteriaTitle}>Password strength:</Text>
            {passwordCriteria.map((c, i) => {
              const met = c.test(password);
              return (
                <View key={i} style={styles.criteriaRow}>
                  <Text style={[styles.criteriaIcon, met ? styles.metColor : styles.unmetColor]}>
                    {met ? '✓' : '○'}
                  </Text>
                  <Text style={[styles.criteriaText, met ? styles.metColor : styles.unmetColor]}>
                    {c.label}
                  </Text>
                </View>
              );
            })}
          </View>
        )}

        {/* Confirm Password */}
        <View style={styles.passwordWrapper}>
          <TextInput
            style={styles.passwordInput}
            placeholder="Confirm Password"
            placeholderTextColor="#999"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            secureTextEntry={!showConfirmPassword}
          />
          <TouchableOpacity onPress={() => setShowConfirmPassword(!showConfirmPassword)} style={styles.eyeButton}>
            <Text style={styles.eyeText}>{showConfirmPassword ? '🙈' : '👁️'}</Text>
          </TouchableOpacity>
        </View>

        {/* Match feedback — only appears once user starts typing in confirm field */}
        {confirmPassword.length > 0 && (
          <Text style={[styles.matchText, passwordsMatch ? styles.metColor : styles.errorColor]}>
            {passwordsMatch ? '✓ Passwords match' : '✗ Passwords do not match'}
          </Text>
        )}

        {/* Phone with Country Picker */}
        <View style={styles.phoneRow}>
          <TouchableOpacity
            style={styles.countryPicker}
            onPress={() => setShowPicker(true)}
          >
            <CountryPicker
              countryCode={countryCode}
              withFlag
              withCallingCode
              withFilter
              withEmoji
              visible={showPicker}
              onSelect={(country) => {
                setCountryCode(country.cca2);
                setCallingCode(country.callingCode[0]);
                setShowPicker(false);
              }}
              onClose={() => setShowPicker(false)}
            />
            <Text style={styles.callingCode}>+{callingCode}</Text>
          </TouchableOpacity>

          <TextInput
            style={styles.phoneInput}
            placeholder="Phone number"
            placeholderTextColor="#999"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
          />
        </View>

        <TouchableOpacity style={styles.button} onPress={handleRegister} disabled={loading}>
          {loading
            ? <ActivityIndicator color="#0f0f0f" />
            : <Text style={styles.buttonText}>Continue</Text>
          }
        </TouchableOpacity>

        <TouchableOpacity onPress={() => navigation.navigate('Login')}>
          <Text style={styles.linkText}>
            Already have an account? <Text style={styles.linkBold}>Login</Text>
          </Text>
        </TouchableOpacity>

        {/* Extra space so keyboard never covers the last element */}
        <View style={{ height: 40 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: '#0f0f0f',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 24,
  },
  title: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#FFD700',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#aaa',
    textAlign: 'center',
    marginBottom: 40,
  },
  input: {
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    color: '#fff',
    fontSize: 15,
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  inputError: {
    borderColor: '#FF5252',
  },
  errorHint: {
    color: '#FF5252',
    fontSize: 12,
    marginBottom: 10,
    marginLeft: 4,
  },
  passwordWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2a2a2a',
    marginBottom: 10,
    paddingRight: 12,
  },
  passwordInput: {
    flex: 1,
    padding: 16,
    color: '#fff',
    fontSize: 15,
  },
  eyeButton: {
    padding: 4,
  },
  eyeText: {
    fontSize: 18,
  },
  criteriaBox: {
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  criteriaTitle: {
    color: '#aaa',
    fontSize: 13,
    marginBottom: 8,
    fontWeight: '600',
  },
  criteriaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 5,
    gap: 8,
  },
  criteriaIcon: {
    fontSize: 13,
    fontWeight: 'bold',
    width: 16,
  },
  criteriaText: {
    fontSize: 13,
    flex: 1,
  },
  metColor: {
    color: '#4CAF50',
  },
  unmetColor: {
    color: '#888',
  },
  errorColor: {
    color: '#FF5252',
  },
  matchText: {
    fontSize: 13,
    marginBottom: 12,
    marginLeft: 4,
    fontWeight: '500',
  },
  phoneRow: {
    flexDirection: 'row',
    marginBottom: 16,
    gap: 10,
  },
  countryPicker: {
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#2a2a2a',
    flexDirection: 'row',
    alignItems: 'center',
  },
  callingCode: {
    color: '#fff',
    fontSize: 15,
    marginLeft: 6,
  },
  phoneInput: {
    flex: 1,
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 16,
    color: '#fff',
    fontSize: 15,
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  button: {
    backgroundColor: '#FFD700',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginBottom: 20,
    marginTop: 8,
  },
  buttonText: {
    color: '#0f0f0f',
    fontWeight: 'bold',
    fontSize: 16,
  },
  linkText: {
    color: '#aaa',
    textAlign: 'center',
    fontSize: 14,
  },
  linkBold: {
    color: '#FFD700',
    fontWeight: 'bold',
  },
});