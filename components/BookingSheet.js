import { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, FlatList, ActivityIndicator,
  Platform, Modal, Keyboard
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const GOOGLE_API_KEY = 'AIzaSyCt4jhAP_jXEIqZWA6JjPXfIKejAsl3fYQ';

export default function BookingSheet({ pickupLocation, onConfirm }) {
  const [pickupText, setPickupText] = useState(pickupLocation?.address || 'Current Location');
  const [dropoffText, setDropoffText] = useState('');
  const [dropoff, setDropoff] = useState(null);
  const [searchModal, setSearchModal] = useState(false);
  const [activeField, setActiveField] = useState(null);
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState([]);

  const searchPlaces = async (query) => {
    if (!query || query.length < 3) {
      setSuggestions([]);
      return;
    }
    try {
      const url = `https://maps.googleapis.com/maps/api/place/autocomplete/json?input=${encodeURIComponent(query)}&key=${GOOGLE_API_KEY}`;
      const res = await fetch(url);
      const data = await res.json();
      console.log('Status:', data.status, 'Count:', data.predictions?.length);
      setSuggestions(data.predictions || []);
    } catch (e) {
      console.error('Places search error:', e);
    }
  };

  const getCoordinates = async (placeId) => {
    try {
      const res = await fetch(
        `https://maps.googleapis.com/maps/api/place/details/json?place_id=${placeId}&key=${GOOGLE_API_KEY}`
      );
      const data = await res.json();
      const loc = data.result.geometry.location;
      return {
        latitude: loc.lat,
        longitude: loc.lng,
        address: data.result.formatted_address
      };
    } catch (e) {
      console.error('Place details error:', e);
    }
  };

  const openSearch = (field) => {
    setActiveField(field);
    setSuggestions([]);
    setSearchModal(true);
  };

  const handleSelectSuggestion = async (item) => {
    setLoading(true);
    const coords = await getCoordinates(item.place_id);
    setLoading(false);
    setSuggestions([]);
    Keyboard.dismiss();

    if (activeField === 'pickup') {
      setPickupText(coords.address);
    } else {
      setDropoffText(coords.address);
      setDropoff(coords);
    }
    setSearchModal(false);
    setActiveField(null);
  };

  const handleConfirm = () => {
    if (!dropoff) return;
    onConfirm({
      pickup: pickupLocation || { latitude: 0, longitude: 0, address: pickupText },
      dropoff,
    });
  };

  const currentText = activeField === 'pickup' ? pickupText : dropoffText;

  return (
    <>
      {/* Main bottom sheet */}
      <View style={styles.sheet}>
        <Text style={styles.title}>Where to?</Text>

        {/* Pickup field */}
        <TouchableOpacity
          style={styles.input}
          onPress={() => openSearch('pickup')}
        >
          <View style={styles.dot} />
          <Text style={styles.inputText} numberOfLines={1}>
            {pickupText || 'Pickup location'}
          </Text>
        </TouchableOpacity>

        {/* Dropoff field */}
        <TouchableOpacity
          style={[styles.input, dropoffText && styles.inputActive]}
          onPress={() => openSearch('dropoff')}
        >
          <View style={[styles.dot, styles.dotDropoff]} />
          <Text
            style={[styles.inputText, !dropoffText && styles.placeholder]}
            numberOfLines={1}
          >
            {dropoffText || 'Where to?'}
          </Text>
        </TouchableOpacity>

        {/* Confirm button */}
        <TouchableOpacity
          style={[styles.confirmBtn, !dropoff && styles.confirmBtnDisabled]}
          onPress={handleConfirm}
          disabled={!dropoff}
        >
          <Text style={styles.confirmText}>Confirm Destination</Text>
        </TouchableOpacity>
      </View>

      {/* Full screen search modal */}
      <Modal
        visible={searchModal}
        animationType="slide"
        onRequestClose={() => {
          setSearchModal(false);
          setSuggestions([]);
          Keyboard.dismiss();
        }}
      >
        <SafeAreaView style={styles.modalContainer}>
          {/* Modal header */}
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => {
              setSearchModal(false);
              setSuggestions([]);
              Keyboard.dismiss();
            }}>
              <Text style={styles.backBtn}>← Back</Text>
            </TouchableOpacity>
            <Text style={styles.modalTitle}>
              {activeField === 'pickup' ? 'Set Pickup' : 'Set Destination'}
            </Text>
          </View>

          {/* Search input */}
          <View style={styles.modalInputWrapper}>
            <View style={[styles.dot, activeField === 'dropoff' && styles.dotDropoff]} />
            <TextInput
              style={styles.modalInput}
              placeholder={activeField === 'pickup' ? 'Search pickup...' : 'Search destination...'}
              placeholderTextColor="#666"
              autoFocus
              value={currentText}
              onChangeText={(t) => {
                if (activeField === 'pickup') setPickupText(t);
                else setDropoffText(t);
                searchPlaces(t);
              }}
            />
            {loading && <ActivityIndicator color="#FFD700" size="small" />}
          </View>

          {/* Results list */}
          <FlatList
            data={suggestions}
            keyExtractor={(item) => item.place_id}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingBottom: 40 }}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.suggestion}
                onPress={() => handleSelectSuggestion(item)}
              >
                <Text style={styles.suggestionMain}>
                  {item.structured_formatting?.main_text}
                </Text>
                <Text style={styles.suggestionSub}>
                  {item.structured_formatting?.secondary_text}
                </Text>
              </TouchableOpacity>
            )}
            ListEmptyComponent={
              currentText.length >= 3 && !loading ? (
                <Text style={styles.noResults}>No results found</Text>
              ) : (
                <Text style={styles.noResults}>Start typing to search...</Text>
              )
            }
          />
        </SafeAreaView>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  sheet: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#0f0f0f',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: Platform.OS === 'ios' ? 40 : 24,
    borderTopWidth: 1,
    borderColor: '#2a2a2a',
  },
  title: {
    color: '#FFD700',
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  input: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  inputActive: { borderColor: '#FFD700' },
  inputText: { color: '#fff', fontSize: 15, flex: 1 },
  placeholder: { color: '#666' },
  dot: {
    width: 10, height: 10,
    borderRadius: 5,
    backgroundColor: '#FFD700',
    marginRight: 12,
  },
  dotDropoff: { backgroundColor: '#fff', borderRadius: 2 },
  confirmBtn: {
    backgroundColor: '#FFD700',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  confirmBtnDisabled: { backgroundColor: '#333' },
  confirmText: { color: '#0f0f0f', fontWeight: 'bold', fontSize: 16 },
  modalContainer: {
    flex: 1,
    backgroundColor: '#0f0f0f',
    paddingTop: Platform.OS === 'ios' ? 56 : 40,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#2a2a2a',
    gap: 16,
  },
  backBtn: {
    color: '#FFD700',
    fontSize: 16,
    fontWeight: 'bold',
  },
  modalTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  modalInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1a1a1a',
    margin: 16,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#FFD700',
  },
  modalInput: {
    flex: 1,
    color: '#fff',
    fontSize: 15,
  },
  suggestion: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#2a2a2a',
  },
  suggestionMain: { color: '#fff', fontSize: 15, fontWeight: '600' },
  suggestionSub: { color: '#888', fontSize: 13, marginTop: 2 },
  noResults: {
    color: '#666',
    textAlign: 'center',
    marginTop: 40,
    fontSize: 14,
  },
});