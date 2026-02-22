import React from "react";
import { View, Text, Image, StyleSheet, Dimensions } from "react-native";
import Carousel from "react-native-snap-carousel";

const { width } = Dimensions.get("window");

const data = [
    {
        title: "Eat Healthier & Manage",
        subtitle: "Nutrition",
        image: require("@/assets/images/overlay.png"), // Replace with your image path
    },
    {
        title: "Consult a Doctor",
        subtitle: "Health",
        image: require("@/assets/images/overlay1.png"), // Replace with your image path
    },
];

const SliderComponent = () => {
    const renderItem = ({ item }) => (
        <View style={styles.card}>
            <Image source={item.image} style={styles.image} />
            <View style={styles.overlay} />
            <View style={styles.textContainer}>
                <Text style={styles.title}>{item.title}</Text>
                <Text style={styles.subtitle}>{item.subtitle}</Text>
            </View>
        </View>
    );

    return (
        <Carousel
            data={data}
            renderItem={renderItem}
            sliderWidth={width}
            itemWidth={width * 0.8}
            loop
            autoplay
            autoplayInterval={3000}
        />
    );
};

const styles = StyleSheet.create({
    card: {
        borderRadius: 15,
        overflow: "hidden",
        position: "relative",
    },
    image: {
        width: "100%",
        height: 250,
        borderRadius: 15,
    },
    overlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: "rgba(0, 0, 0, 0.3)",
    },
    textContainer: {
        position: "absolute",
        bottom: 20,
        left: 20,
    },
    title: {
        fontSize: 18,
        fontWeight: "bold",
        color: "white",
    },
    subtitle: {
        fontSize: 14,
        color: "white",
    },
});

export default SliderComponent;
