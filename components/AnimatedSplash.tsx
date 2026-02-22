import React, { useEffect, useState } from 'react';

import { View, StyleSheet, ImageBackground, Text, Image } from 'react-native';

import Animated, {

  useSharedValue,

  useAnimatedStyle,

  withTiming,

  withDelay,

  runOnJS,
  withRepeat,
  withSequence

} from 'react-native-reanimated';

import { useTheme } from '@/context/ThemeContext';
import { Dimensions } from 'react-native';



type AnimatedSplashProps = {

  onComplete: () => void;

};



export function AnimatedSplash({ onComplete }: AnimatedSplashProps) {

  const { theme } = useTheme();
  const BACKGROUND_IMAGES = [
    require('@/assets/images/splash.png'), // Replace with your image paths
    require('@/assets/images/bg-image1.png'), // Replace with your image paths
    require('@/assets/images/bg-image2.png'),
    require('@/assets/images/bg-image.png'),
  ];
  const BACKGROUND_IMAGE = require('@/assets/images/splash.png');

  const LOGO_IMAGE = require('@/assets/images/logo.png');

  const [imageLoaded, setImageLoaded] = useState(true);

  const imageIndex = useSharedValue(0);
  const translateX = useSharedValue(0);
  const { width } = Dimensions.get('window');
  console.log("Width:", width); // Add this line  
  const imageScale = useSharedValue(0.5); // Start at 50% for logo
  const animationProgress = useSharedValue(0);
  const IMAGE_WIDTH = width; // Each image takes full screen width
  const TOTAL_WIDTH = IMAGE_WIDTH * BACKGROUND_IMAGES.length;
  const IMAGE_DISPLAY_TIME = 5000; // Increased duration per image
  const TOTAL_ANIMATION_TIME = BACKGROUND_IMAGES.length * IMAGE_DISPLAY_TIME;
  const textTranslateY = useSharedValue(250); // Text starts off-screen at the bottom

  const textOpacity = useSharedValue(0); // Text starts invisible

  useEffect(() => {

    if (!imageLoaded) return;

    // const animateBackground = () => {
    //   translateX.value = withTiming(-width, { duration: 3000 }, () => {
    //     if (imageIndex.value < BACKGROUND_IMAGES.length - 1) {
    //       imageIndex.value += 1;
    //     } else {
    //       imageIndex.value = 0;
    //     }
    //     translateX.value = withTiming(0, { duration: 0 }); // Reset instantly
    //     animateBackground();
    //   });
    // };

    // Animate image from 50% to 80%

    imageScale.value = withTiming(2, { duration: 2000 });



    // Animate text to slide up and fade in after the image animation completes

    textTranslateY.value = withDelay(2000, withTiming(0, { duration: 400 }));

    textOpacity.value = withDelay(100, withTiming(1, { duration: 500 }));



    // After the entire animation (logo + text), trigger onComplete

    setTimeout(() => {

      runOnJS(onComplete)();

    }, 3500); // Wait for the full animation to complete

  }, []);


  useEffect(() => {
    animationProgress.value = withRepeat(
      withTiming(-TOTAL_WIDTH + IMAGE_WIDTH, {
        duration: TOTAL_ANIMATION_TIME,
      }),
      -1, // Infinite loop
      false // No reverse animation
    );
  }, []);

  // Animated Styles for Image (Logo)

  const imageStyle = useAnimatedStyle(() => ({

    transform: [{ scale: imageScale.value }],

  }));



  // Animated Styles for Text

  const textStyle = useAnimatedStyle(() => ({

    transform: [{ translateY: textTranslateY.value }],

    opacity: textOpacity.value,

  }));

  const animatedBackgroundStyle = useAnimatedStyle(() => {
    return {
      transform: [{ translateX: animationProgress.value }],
    };
  });

  return (

    <View style={styles.container}>

      {/* Static Background Image */}
      <View style={styles.backgroundContainer}>
        <Animated.View style={[styles.background, animatedBackgroundStyle, { width: width * BACKGROUND_IMAGES.length, flexDirection: 'row' }]}>
          {BACKGROUND_IMAGES.map((image, index) => (
            <ImageBackground
              key={index}
              source={image}
              style={[styles.backgroundImage, { width: width }]}
              resizeMode="cover"
              onError={(error) => console.error('Image loading error:', error)}
            />
          ))}
        </Animated.View>
      </View>



      <View style={styles.overlay}>

        {/* Animated Logo */}

        <Animated.Image

          source={require('@/assets/images/logo.png')}

          style={[styles.logo, imageStyle]} // Animated logo style

        />



        {/* Animated Text (Invisible until logo animation finishes) */}

        <Animated.Text style={[styles.text, textStyle]}>

          Your Journey to Wellness Starts Here
        </Animated.Text>

      </View>


    </View>

  );

}



const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  backgroundContainer: {
    flex: 1,
    overflow: 'hidden',
  },
  background: {
    height: '100%',
  },
  backgroundImage: {
    height: '100%',
  },
  overlay: {
    flex: 1,
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logo: {
    width: 150,
    height: 150,
    resizeMode: 'contain',
  },
  text: {
    fontSize: 18,
    color: 'white',
    fontWeight: 'medium',
    textAlign: 'center',
    fontFamily: 'Poppins-Medium',
    marginTop: 5,
  },
});