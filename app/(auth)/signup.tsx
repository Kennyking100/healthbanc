import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Platform,
  Alert,
  ImageBackground,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Formik } from 'formik';
import * as Yup from 'yup';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import { format } from 'date-fns';
import { router } from 'expo-router';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import { useDispatch, useSelector, TypedUseSelectorHook } from "react-redux";
import { RootState } from "@/store"; // Adjust the path to your RootState
import { signUp } from "../../store/actions/authActions";
import { encryptData } from '@/utils/crypto';
import { useSignUp } from '@/hooks/useAuths'; // Adjust the path to your useLogin hook
import CustomModal from '@/components/CustomModal'; // Adjust path if necessary

import { AppDispatch } from '@/store'; // Import your typed AppDispatch
import { NIGERIAN_STATES } from '@/constants/states';
import LoaderModal from '@/components/Loader';
import { VerificationLoadingModal } from '@/components/VerificationLoadingModal';
import { StatusModal } from '@/components/StatusModal';
import { useUserDataStore } from '@/store/userDataStore';
import { useLogger } from '@/context/LogtailProvider';
import { initializeUserSession } from '@/store/reminderStore';
import { useCart } from '@/context/CartContext';
const validationSchema = Yup.object().shape({
  firstName: Yup.string()
    .matches(/^[A-Za-z]+$/, 'Enter your first name, letters only')
    .required('First name is required'),
  lastName: Yup.string()
    .matches(/^[A-Za-z]+$/, 'Enter your last name, letters only')
    .required('Last name is required'),
  email: Yup.string()
    .email('Invalid email address')
    .required('Email is required'),
  phoneNumber: Yup.string()
    .matches(/^[0-9]{10,11}$/, 'Phone number must be 10-11 digits')
    .required('Phone number is required'),
  dateOfBirth: Yup.date()
    .max(new Date(), 'Date of birth cannot be in the future')
    .required('Date of birth is required'),
  gender: Yup.number()
    .oneOf([0, 1, 2], 'Please select a valid gender')
    .required('Gender is required'),
  state: Yup.string().required('State is required'),
  address: Yup.string().required('Address is required'),
  password: Yup.string()
    .min(8, 'Password must be at least 8 characters')
    .matches(/[a-z]/, 'Password must contain at least one lowercase letter')
    .matches(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .matches(/[0-9]/, 'Password must contain at least one number')
    .matches(/[!@#$%^&*]/, 'Password must contain at least one special character')
    .required('Password is required'),
});

const genderOptions = [
  { label: 'Male', value: 0 },
  { label: 'Female', value: 1 },
  // { label: 'Other', value: 2 },
];

interface SignUpPayload {
  email: string;
  firstName: string;
  lastName: string;
  password: string;
  phoneNumber: string;
  dateOfBirth: string;
  gender: number;
  state: string;
  address: string;
  referralCode: string;
  encryptedEmail: string;
}

interface SignUpError {
  data?: {
    description?: string;
  };
}

interface FormValues {
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  dateOfBirth: string;
  gender: string;
  password: string;
  state: string;
  address: string;
  referralCode: string;
}

export default function CreateAccount() {
  const [isDatePickerVisible, setDatePickerVisible] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [selectedGender, setSelectedGender] = useState('');
  const [showGenderModal, setShowGenderModal] = useState(false);
  const [showStateModal, setShowStateModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const register = useSignUp();
  const [mystatus, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState<string | null>(null);
  const updateProfile = useUserDataStore(state => state.updateProfile);
  const { log } = useLogger();
  const { switchUser } = useCart();
  // In your component
  const [email, setEmail] = useState("");

  const handleSignUp = async (payload: SignUpPayload, email: string) => {
    try {
      log('Signing up', 'info', {
        payload: payload,
        email: email
      });
      const response = await register.mutateAsync(payload);
      console.log('SignUp response:', response);
      if (response.error) {
        console.error('Error during signUp oooo here:', response.error);
        log('Error during signUp', 'error', {
          error: response.error
        });
        setStatus('error');
        setMessage(response.data.description);
        return;
      }

      setStatus('success');
      updateProfile({
        email: email,
        displayName: payload.firstName,
        fullName: payload.firstName + ' ' + payload.lastName,
        phoneNumber: payload.phoneNumber,
        dob: payload.dateOfBirth,
        gender: payload.gender.toString(),
        state: payload.state,
        address: payload.address,
        referralCode: payload.referralCode ? payload.referralCode : '',
        updatedAt: new Date().toISOString(),
      });
      await initializeUserSession(email);
      await switchUser(email);
      setMessage("Account created successfully. Please check your email for verification.");

      setTimeout(() => {
        setLoading(false);
        router.replace(`/verify-email?email=${email}&payload=${encodeURIComponent(JSON.stringify(payload))}`);
      }, 3000);
    } catch (error: unknown) {
      setStatus('error');
      log('Error during signUp', 'error', {
        error: error
      });
      const signUpError = error as SignUpError;
      setMessage(signUpError.data?.description || 'An error occurred during signup');
      setTimeout(() => {
        setLoading(false);
      }, 3000);
    }
  };
  const handleCloseModal = () => {
    setLoading(false); // Close the modal when the user clicks the close button or taps outside
  };
  const handleStateSelect = (state: string, setFieldValue: any) => {
    setFieldValue('state', state);
    setShowStateModal(false); // Close the modal after selection
  };

  const initialValues = {
    firstName: '',
    lastName: '',
    email: '',
    phoneNumber: '',
    dateOfBirth: '',
    gender: '',
    password: '',
    state: '',
    address: '',
    referralCode: '',
  };

  const handleSubmit = (values: FormValues) => {
    setLoading(true);
    setStatus('loading');
    setMessage('Please wait, we are signing you up for greatness...');
    setEmail(values.email);
    const encryptedEmail = encryptData(values.email);
    const encryptedPassword = encryptData(values.password);
    const firstName = values.firstName;
    const lastName = values.lastName;

    const payload: SignUpPayload = {
      email: encryptedEmail,
      firstName: firstName,
      lastName: lastName,
      password: encryptedPassword,
      phoneNumber: values.phoneNumber,
      dob: values.dateOfBirth,
      gender: parseInt(values.gender, 10),
      state: values.state,
      address: values.address,
      referralCode: values.referralCode ? values.referralCode : '',
      encryptedEmail: encryptedEmail
    };

    handleSignUp(payload, values.email);
  };

  return (
    <ImageBackground
      source={require('@/assets/images/Bg-pattern.png')}
      style={{ flex: 1 }}
      resizeMode="cover"
      imageStyle={{ opacity: 0.3 }}
    >
      <View style={{ flex: 1, marginTop: 50 }}>

        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <Ionicons name="chevron-back" size={24} color="#333" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Create Account</Text>
          <View style={{ width: 24 }} />
        </View>

        <Formik
          initialValues={initialValues}
          validationSchema={validationSchema}
          onSubmit={handleSubmit}
        >
          {({
            handleChange,
            handleBlur,
            handleSubmit,
            values,
            errors,
            touched,
            setFieldValue,
            setFieldTouched,
            setFieldError,
          }) => (
            <View style={{ flex: 1 }}>

              <KeyboardAwareScrollView
                contentContainerStyle={styles.container}
                keyboardShouldPersistTaps="handled"
                enableOnAndroid={true}
                showsVerticalScrollIndicator={true}
                extraScrollHeight={Platform.OS === 'ios' ? 150 : 200}
                enableResetScrollToCoords={false}
                scrollEnabled={true}
                keyboardDismissMode="on-drag"
              >

                <View style={styles.formContainer}>
                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>Last Name</Text>
                    <TextInput
                      style={[
                        styles.input,
                        touched.lastName && errors.lastName && styles.inputError,
                      ]}
                      placeholder="Enter last name"
                      value={values.lastName}
                      onChangeText={handleChange('lastName')}
                      onBlur={handleBlur('lastName')}
                    />
                    {touched.lastName && errors.lastName && (
                      <Text style={styles.errorText}>{errors.lastName}</Text>
                    )}
                  </View>
                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>First Name</Text>
                    <TextInput
                      style={[
                        styles.input,
                        touched.firstName && errors.firstName && styles.inputError,
                      ]}
                      placeholder="Enter first name"
                      value={values.firstName}
                      onChangeText={handleChange('firstName')}
                      onBlur={handleBlur('firstName')}
                    />
                    {touched.firstName && errors.firstName && (
                      <Text style={styles.errorText}>{errors.firstName}</Text>
                    )}
                  </View>
                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>Email Address</Text>
                    <TextInput
                      style={[
                        styles.input,
                        touched.email && errors.email && styles.inputError,
                      ]}
                      placeholder="Enter email address"
                      keyboardType="email-address"
                      value={values.email}
                      onChangeText={handleChange('email')}
                      onBlur={handleBlur('email')}
                      autoCapitalize="none"
                    />
                    {touched.email && errors.email && (
                      <Text style={styles.errorText}>{errors.email}</Text>
                    )}
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>Phone Number</Text>
                    <View style={[
                      styles.phoneInput,
                      touched.phoneNumber && errors.phoneNumber && styles.inputError,
                    ]}>
                      <Text style={styles.phoneCode}>+234</Text>
                      <TextInput
                        style={styles.phoneNumber}
                        placeholder="Enter phone number"
                        keyboardType="phone-pad"
                        value={values.phoneNumber}
                        onChangeText={handleChange('phoneNumber')}
                        onBlur={handleBlur('phoneNumber')}
                      />
                    </View>
                    {touched.phoneNumber && errors.phoneNumber && (
                      <Text style={styles.errorText}>{errors.phoneNumber}</Text>
                    )}
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>Date of Birth</Text>
                    <TouchableOpacity
                      style={[
                        styles.input,
                        touched.dateOfBirth && errors.dateOfBirth && styles.inputError,
                      ]}
                      onPress={() => setDatePickerVisible(true)}
                    >
                      <Text style={styles.placeholderText}>
                        {values.dateOfBirth
                          ? format(new Date(values.dateOfBirth), 'dd/MM/yyyy')
                          : 'dd/mm/yyyy'}
                      </Text>
                      <Ionicons name="calendar-outline" size={20} color="#666" />
                    </TouchableOpacity>
                    {touched.dateOfBirth && errors.dateOfBirth && (
                      <Text style={styles.errorText}>{errors.dateOfBirth}</Text>
                    )}
                    <DateTimePickerModal
                      isVisible={isDatePickerVisible}
                      mode="date"
                      maximumDate={new Date(new Date().setFullYear(new Date().getFullYear() - 18))}
                      onConfirm={(date) => {
                        setDatePickerVisible(false);

                        // Calculate age
                        const today = new Date();
                        const birthDate = new Date(date);
                        let age = today.getFullYear() - birthDate.getFullYear();
                        const monthDiff = today.getMonth() - birthDate.getMonth();

                        // Adjust age if birthday hasn't occurred yet this year
                        if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
                          age--;
                        }

                        if (age >= 18) {
                          setFieldValue('dateOfBirth', date);
                        } else {
                          // User is under 18, show error and alert
                          setFieldValue('dateOfBirth', '');
                          setFieldTouched('dateOfBirth', true);
                          setFieldError('dateOfBirth', 'You must be at least 18 years old');

                          // Show alert for better UX
                          Alert.alert(
                            "Age Restriction",
                            "You must be at least 18 years old to register for this service.",
                            [
                              { text: "OK", onPress: () => console.log("Age restriction alert closed") }
                            ]
                          );
                        }
                      }}
                      onCancel={() => setDatePickerVisible(false)}
                    />

                    {/* Helper text for better UX */}
                    <Text style={styles.helperText}>
                      You must be at least 18 years old to register
                    </Text>
                  </View>

                  {/* Gender Field */}
                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>Gender</Text>
                    <TouchableOpacity
                      style={[
                        styles.input,
                        touched.gender && errors.gender && styles.inputError,
                      ]}
                      onPress={() => setShowGenderModal(true)}
                    >
                      <Text style={styles.placeholderText}>
                        {
                          genderOptions.find(option => option.value === parseInt(values.gender, 10))?.label || 'Select gender'
                        }
                      </Text>
                      <Ionicons name="chevron-down" size={20} color="#666" />
                    </TouchableOpacity>
                    {touched.gender && errors.gender && (
                      <Text style={styles.errorText}>{errors.gender}</Text>
                    )}
                    {showGenderModal && (
                      <View style={styles.genderModal}>
                        {genderOptions.map((option) => (
                          <TouchableOpacity
                            key={option.value}
                            style={styles.genderOption}
                            onPress={() => {
                              setFieldValue('gender', option.value.toString());
                              setShowGenderModal(false);
                            }}
                          >
                            <Text style={styles.genderOptionText}>{option.label}</Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    )}
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>State</Text>
                    <TouchableOpacity
                      style={[
                        styles.input,
                        touched.state && errors.state && styles.inputError,
                      ]}
                      onPress={() => setShowStateModal(true)}
                    >
                      <Text style={styles.placeholderText}>
                        {values.state ? values.state.charAt(0).toUpperCase() + values.state.slice(1) : 'Select state'}
                      </Text>
                      <Ionicons name="chevron-down" size={20} color="#666" />
                    </TouchableOpacity>
                    {touched.state && errors.state && (
                      <Text style={styles.errorText}>{errors.state}</Text>
                    )}
                    <CustomModal visible={showStateModal} onClose={() => setShowStateModal(false)}>
                      <View style={styles.stateModal}>
                        {NIGERIAN_STATES.map((option) => (
                          <TouchableOpacity
                            key={option}
                            style={{ ...styles.genderOption, paddingHorizontal: 0 }}
                            onPress={() => handleStateSelect(option, setFieldValue)}
                          >
                            <Text style={styles.genderOptionText}>{option}</Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    </CustomModal>
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>Address</Text>
                    <TextInput
                      style={[
                        styles.input,
                        touched.address && errors.address && styles.inputError,
                      ]}
                      numberOfLines={4}
                      placeholder="Enter your address here"
                      value={values.address}
                      onChangeText={handleChange('address')}
                      onBlur={handleBlur('address')}
                    />
                    {touched.address && errors.address && (
                      <Text style={styles.errorText}>{errors.address}</Text>
                    )}
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>Referral Code</Text>
                    <TextInput
                      style={[
                        styles.input,
                        touched.referralCode && errors.referralCode && styles.inputError,
                      ]}
                      placeholder="Enter referral code (optional)"
                      value={values.referralCode}
                      onChangeText={handleChange('referralCode')}
                      onBlur={handleBlur('referralCode')}
                    />
                    {touched.referralCode && errors.referralCode && (
                      <Text style={styles.errorText}>{errors.referralCode}</Text>
                    )}
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>Password</Text>
                    <View style={[
                      styles.input,
                      touched.password && errors.password && styles.inputError,
                    ]}>
                      <TextInput
                        style={styles.passwordInput}
                        placeholder="Password"
                        secureTextEntry={!showPassword}
                        value={values.password}
                        onChangeText={handleChange('password')}
                        onBlur={handleBlur('password')}
                      />
                      <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                        <Ionicons
                          name={showPassword ? "eye-outline" : "eye-off-outline"}
                          size={20}
                          color="#666"
                        />
                      </TouchableOpacity>
                    </View>
                    {touched.password && errors.password && (
                      <Text style={styles.errorText}>{errors.password}</Text>
                    )}
                    <Text style={styles.passwordGuide}>
                      Password must contain at least 8 characters, including uppercase, lowercase, number, and special character
                    </Text>
                  </View>

                  {/* Adding extra space at the bottom to ensure form is scrollable to the end */}
                  <View style={{ height: 50 }} />
                </View>

              </KeyboardAwareScrollView>

              <View style={styles.bottomSection}>
                <TouchableOpacity
                  style={styles.button}
                  onPress={() => handleSubmit()}
                >
                  <Text style={styles.signUpButtonText}>Sign Up</Text>
                </TouchableOpacity>

                <View style={styles.signInContainer}>
                  <Text style={styles.signInText}>Already have an account?</Text>
                  <TouchableOpacity onPress={() => router.push('/login')}>
                    <Text style={styles.signInLink}>Sign In</Text>

                  </TouchableOpacity>

                </View>
              </View>
              <StatusModal
                visible={loading}
                mystatus={mystatus}
                message={message}
                onClose={handleCloseModal} // Pass the close function to the modal
              />
            </View>
          )}

        </Formik>
      </View>
    </ImageBackground>

  );
}

const styles = StyleSheet.create({
  container: {
    // backgroundColor: '#f8f9fa',
    paddingVertical: 10,
    // Remove flex: 1 from here
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 16,
    // backgroundColor: '#fff',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  formContainer: {
    padding: 16,
    paddingBottom: 1, // Extra padding at bottom for better scrolling
  },
  inputGroup: {
    marginBottom: 24,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    color: '#141414',
    marginBottom: 8,
  },
  input: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#fff',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e8f2fe',
    padding: 16,
  },
  inputError: {
    borderColor: '#ff4444',
  },
  errorText: {
    color: '#ff4444',
    fontSize: 12,
    marginTop: 4,
  },
  phoneInput: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e8f2fe',
    padding: 16,
  },
  phoneCode: {
    marginRight: 8,
    color: '#141414',
  },
  phoneNumber: {
    flex: 1,
    color: '#666',
  },
  passwordInput: {
    flex: 1,
    color: '#666',
  },
  passwordGuide: {
    fontSize: 14,
    color: '#666',
    marginTop: 8,
    textAlign: 'center',
  },
  placeholderText: {
    color: '#666',
  },
  bottomSection: {
    padding: 24,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e8f2fe',
  },
  signUpButton: {
    backgroundColor: '#34A853',
    borderRadius: 32,
    padding: 16,
    alignItems: 'center',
    marginBottom: 16,
  },
  signUpButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
  },
  signInContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  signInText: {
    fontSize: 14,
    color: '#666',
  },
  button: {
    backgroundColor: '#4285f4',
    paddingVertical: 16,
    paddingHorizontal: 32,
    marginBottom: 24,
    borderRadius: 9999,
    shadowColor: '#000',
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    shadowOffset: {
      width: 0,
      height: 8,
    },
    shadowOpacity: 0.25,
    shadowRadius: 30,
    elevation: 10, // for Android
  },
  signInLink: {
    fontSize: 14,
    color: '#4285f4',
    fontWeight: '500',
    marginLeft: 4,
  },
  genderModal: {
    position: 'absolute',
    top: '100%',
    left: 0,
    right: 0,
    backgroundColor: '#fff',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e8f2fe',
    marginTop: 4,
    zIndex: 1000,
  },
  stateModal: {
    padding: 10,
    // maxHeight: 300, // Limit height and make it scrollable if needed
  },
  genderOption: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e8f2fe',
  },
  genderOptionText: {
    color: '#333',
    fontSize: 14,
  },
  helperText: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
});