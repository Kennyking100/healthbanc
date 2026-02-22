import React from 'react';
import { View, StyleSheet } from 'react-native';
import GifImage from '@lowkeychat/react-native-gif';

interface MyComponentProps {
    source: any;
    style: any
}

const GifCom: React.FC<MyComponentProps> = ({ source, style }) => {
    return (
        <View style={styles.container}>
            <GifImage
                source={source}
                style={style}
                resizeMode="cover" // You can change "cover" to "contain", "stretch", etc., based on your needs
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    gif: {
        width: 300,
        height: 200,
    },
});

export default GifCom;