export type TripResultsParams = {
  savedTripId?: string;
  url?: string;
  title?: string;
  country?: string;
  from?: string;
  to?: string;
  travelers?: number;
  budget?: string;
  originLabel?: string;
  originLat?: number;
  originLng?: number;
  destinationName?: string;
  destinationCountry?: string;
  destinationLat?: number;
  destinationLng?: number;
};

export type StayDetailsParams = {
  hotel: {
    id: number;
    name: string;
    address: string | null;
    latitude: number;
    longitude: number;
    distanceKm: number;
    stars: number | null;
    website: string | null;
    phone: string | null;
    type: string | null;
    imageUrl: string | null;
    estimatedPricePerNight: number | null;
  };
  destinationName?: string;
  from?: string;
  to?: string;
  travelers?: number;
  nights?: number;
};

export type BookingConfirmationParams = {
  hotelName: string;
  hotelAddress?: string | null;
  imageUrl?: string | null;
  destinationName?: string;
  from?: string;
  to?: string;
  travelers?: number;
  nights: number;
  totalPrice?: number | null;
  pricePerNight?: number | null;
};

export type ItineraryParams = TripResultsParams & { tripTitle?: string };

export type RootStackParamList = {
  GetStarted: undefined;
  Login: undefined;
  Register: undefined;
  Main: undefined;
  TripResults: TripResultsParams | undefined;
  StayDetails: StayDetailsParams;
  BookingConfirmation: BookingConfirmationParams;
  Itinerary: ItineraryParams | undefined;
};

export type StaysParams = {
  destinationName?: string;
  destinationCountry?: string;
  latitude?: number;
  longitude?: number;
  from?: string;
  to?: string;
  travelers?: number;
};

export type MainTabParamList = {
  Home: undefined;
  SavedTrips: undefined;
  Stays: StaysParams | undefined;
  Profile: undefined;
};
