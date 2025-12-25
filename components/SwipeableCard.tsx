import React, { useState, useCallback, useEffect } from 'react';
import { StyleSheet, View, Text, Dimensions, Image } from 'react-native';
import { GestureHandlerRootView, GestureDetector, Gesture } from 'react-native-gesture-handler';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  interpolate,
  runOnJS,
  withTiming,
  Extrapolation,
} from 'react-native-reanimated';

const { width, height } = Dimensions.get('window');
const SWIPE_THRESHOLD = width * 0.3;

const SPRING_CONFIG = {
  damping: 20,
  stiffness: 90,
  mass: 1,
  overshootClamping: false,
  restDisplacementThreshold: 0.01,
  restSpeedThreshold: 2,
};

type CardData = {
  id: number;
  text: string;
  imageUrl: string; 
};

const DATA: CardData[] = [
  { id: 1, text: 'Mountains', imageUrl: 'https://picsum.photos/id/1036/400/600' },
  { id: 2, text: 'Cityscape', imageUrl: 'https://picsum.photos/id/1048/400/600' },
  { id: 3, text: 'Forest', imageUrl: 'https://picsum.photos/id/1039/400/600' },
  { id: 4, text: 'Ocean', imageUrl: 'https://picsum.photos/id/1015/400/600' },
];

const Card = ({ item, index, activeIndex, totalLength, onSwipeComplete }: { item: CardData; index: number; activeIndex: number; totalLength: number; onSwipeComplete: (direction: string) => void }) => {
  
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);

  // --- LOGIKA POSISI ---
  let position = index - activeIndex;
  // Looping logic
  if (position < 0) {
    position = position + totalLength;
  }

  const isTopCard = position === 0;
  // Kartu paling belakang (baru saja di-swipe dan masuk antrian)
  const isLastCard = position === totalLength - 1;

  // --- PERBAIKAN 1: Reset Value via useEffect ---
  // Kita reset nilai X/Y hanya ketika kartu ini SUDAH BUKAN kartu teratas lagi.
  // Ini mencegah kartu 'melompat' ke tengah saat masih terlihat.
  useEffect(() => {
    if (!isTopCard) {
      translateX.value = 0;
      translateY.value = 0;
    }
  }, [activeIndex, isTopCard, translateX, translateY]); // Trigger saat index berubah

  const pan = Gesture.Pan()
    .enabled(isTopCard)
    .onUpdate((event) => {
      translateX.value = event.translationX;
      translateY.value = event.translationY;
    })
    .onEnd(() => {
      if (Math.abs(translateX.value) > SWIPE_THRESHOLD) {
        const direction = translateX.value > 0 ? 'right' : 'left';
        const targetX = direction === 'right' ? width + 200 : -width - 200;

        translateX.value = withTiming(targetX, { duration: 300 }, () => { 
          runOnJS(onSwipeComplete)(direction);
        });
      } else {
        translateX.value = withSpring(0, SPRING_CONFIG);
        translateY.value = withSpring(0, SPRING_CONFIG);
      }
    });

  const cardStyle = useAnimatedStyle(() => {
    const rotate = interpolate(
      translateX.value,
      [-width, 0, width],
      [-15, 0, 15]
    );

    const scale = withSpring(1 - position * 0.05, SPRING_CONFIG);
    const translateYOffset = withSpring(position * 15, SPRING_CONFIG);
    
    let opacityValue;
    if (isLastCard || position > 2) {
        opacityValue = 0; 
    } else {
        opacityValue = withSpring(1, SPRING_CONFIG);
    }

    return {
      transform: [
        { translateX: isTopCard ? translateX.value : 0 },
        { translateY: (isTopCard ? translateY.value : 0) + translateYOffset },
        { rotate: isTopCard ? `${rotate}deg` : '0deg' },
        { scale },
      ],
      zIndex: totalLength - position,
      opacity: opacityValue,
    };
  });

  const likeStyle = useAnimatedStyle(() => ({
    opacity: isTopCard 
      ? interpolate(translateX.value, [0, width / 4], [0, 1], Extrapolation.CLAMP) 
      : 0,
  }));

  const nopeStyle = useAnimatedStyle(() => ({
    opacity: isTopCard 
      ? interpolate(translateX.value, [-width / 4, 0], [1, 0], Extrapolation.CLAMP) 
      : 0,
  }));

  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[styles.card, cardStyle]}>
        
        <Image 
          source={{ uri: item.imageUrl }}
          style={styles.cardImage}
          resizeMode="cover"
        />
        
        <View style={styles.overlay} />

        {isTopCard && (
            <>
                <Animated.View style={[styles.indicatorContainer, styles.likePosition, likeStyle]}>
                  <Text style={styles.emoji}>❤️</Text>
                </Animated.View>

                <Animated.View style={[styles.indicatorContainer, styles.nopePosition, nopeStyle]}>
                  <Text style={styles.emoji}>❌</Text>
                </Animated.View>
            </>
        )}

        <Text style={styles.text}>{item.text}</Text>
      </Animated.View>
    </GestureDetector>
  );
};

export default function App() {
  const [activeIndex, setActiveIndex] = useState(0);

  const handleSwipeComplete = useCallback((direction: string) => {
    console.log(`Swiped ${direction}`);
    
    setActiveIndex((prev) => {
      const nextIndex = prev + 1;
      if (nextIndex === DATA.length) {
        return 0; 
      }
      return nextIndex;
    });
  }, []);

  return (
    <GestureHandlerRootView style={styles.container}>
      <View style={styles.cardContainer}>
        {DATA.map((item, index) => (
          <Card
            key={item.id}
            item={item}
            index={index}
            activeIndex={activeIndex}
            totalLength={DATA.length}
            onSwipeComplete={handleSwipeComplete}
          />
        ))}
      </View>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },
  cardContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    width: width * 0.9,
    height: height * 0.6,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'absolute', 
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 5,
    backgroundColor: 'white', 
    overflow: 'hidden', 
  },
  cardImage: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.3)', 
  },
  text: {
    fontSize: 28,
    fontWeight: 'bold',
    color: 'white',
    textAlign: 'center',
    zIndex: 10,
    position: 'absolute',
    bottom: 50,
  },
  indicatorContainer: {
    position: 'absolute',
    padding: 10,
    borderRadius: 10,
    zIndex: 100, 
  },
  likePosition: {
    top: 20,
    left: 20,
  },
  nopePosition: {
    top: 20,
    right: 20,
  },
  emoji: {
    fontSize: 36,
  },
  footer: {
    height: 80,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  }
});