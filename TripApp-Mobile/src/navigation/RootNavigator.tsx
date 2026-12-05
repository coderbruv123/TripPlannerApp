import { Ionicons } from '@expo/vector-icons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../auth/AuthContext';
import { FoxLoader } from '../components/FoxLoader';
import { BookingConfirmationScreen } from '../screens/BookingConfirmationScreen';
import { GetStartedScreen } from '../screens/GetStartedScreen';
import { HomeScreen } from '../screens/HomeScreen';
import { ItineraryScreen } from '../screens/ItineraryScreen';
import { LoginScreen } from '../screens/LoginScreen';
import { ProfileScreen } from '../screens/ProfileScreen';
import { RegisterScreen } from '../screens/RegisterScreen';
import { SavedTripsScreen } from '../screens/SavedTripsScreen';
import { StayDetailsScreen } from '../screens/StayDetailsScreen';
import { StaysScreen } from '../screens/StaysScreen';
import { TripResultsScreen } from '../screens/TripResultsScreen';
import { fontFamilies, useAppTheme } from '../theme';
import type { MainTabParamList, RootStackParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

function MainTabs() {
  const insets = useSafeAreaInsets();
  const { colors } = useAppTheme();
  const bottomInset = Math.max(insets.bottom, 8);

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarHideOnKeyboard: true,
        tabBarActiveTintColor: colors.brand,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.lineSoft,
          borderTopWidth: 1,
          height: 68 + bottomInset,
          paddingTop: 8,
          paddingBottom: bottomInset,
          elevation: 0,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontFamily: fontFamilies.label,
          marginTop: 2,
        },
        tabBarIcon: ({ focused, color }) => {
          const icon =
            route.name === 'Home'
              ? focused ? 'compass' : 'compass-outline'
              : route.name === 'SavedTrips'
                ? focused ? 'bookmark' : 'bookmark-outline'
                : route.name === 'Stays'
                  ? focused ? 'bed' : 'bed-outline'
                  : focused ? 'person' : 'person-outline';
          return (
            <View style={{ alignItems: 'center' }}>
              <View style={{ width: 24, height: 3, borderRadius: 999, backgroundColor: focused ? colors.brand : 'transparent', marginBottom: 4 }} />
              <Ionicons name={icon as never} size={24} color={color} />
            </View>
          );
        },
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} options={{ title: 'Trip Planner' }} />
      <Tab.Screen name="SavedTrips" component={SavedTripsScreen} options={{ title: 'Saved Trips' }} />
      <Tab.Screen name="Stays" component={StaysScreen} options={{ title: 'Stays' }} />
      <Tab.Screen name="Profile" component={ProfileScreen} options={{ title: 'Profile' }} />
    </Tab.Navigator>
  );
}

export function RootNavigator() {
  const { isLoggedIn, isBootstrapping } = useAuth();

  if (isBootstrapping) {
    return <FoxLoader fullScreen label="Loading your account..." />;
  }

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {isLoggedIn ? (
        <>
          <Stack.Screen name="Main" component={MainTabs} />
          <Stack.Screen name="TripResults" component={TripResultsScreen} />
          <Stack.Screen name="StayDetails" component={StayDetailsScreen} />
          <Stack.Screen name="BookingConfirmation" component={BookingConfirmationScreen} />
          <Stack.Screen name="Itinerary" component={ItineraryScreen} />
        </>
      ) : (
        <>
          <Stack.Screen name="GetStarted" component={GetStartedScreen} />
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="Register" component={RegisterScreen} />
        </>
      )}
    </Stack.Navigator>
  );
}
