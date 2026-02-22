import React from 'react';
import {
    Modal,
    View,
    ActivityIndicator,
    StyleSheet,
    Dimensions,
    TouchableOpacity,
    Text,
} from 'react-native';
import { WebView } from 'react-native-webview';

const { width, height } = Dimensions.get('window');

type Props = {
    visible: boolean;
    publicKey: string;
    email: string;
    amount: number;
    reference: any;
    onSuccess: (response: any) => void;
    onCancel: () => void;
};

export const PaystackModal: React.FC<Props> = ({
    visible,
    publicKey,
    email,
    amount,
    reference,
    onSuccess,
    onCancel,
}) => {

    console.log('reference:....................', reference);
    console.log('amount:....................', amount);
    console.log('email:....................', email);
    console.log('publicKey:....................', publicKey);
    const htmlContent = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0" />
      <title>Paystack</title>
      <script src="https://js.paystack.co/v2/inline.js"></script>
    </head>
    <body style="margin:0;padding:0;background-color:#fff;height:100vh;" onload="payNow()">
      <script>
        function payNow() {
          const paystack = new PaystackPop();
          paystack.newTransaction({
            key: '${publicKey}',
            email: '${email}',
            amount: ${amount},
            reference: '${reference}',
            onSuccess: function(response) {
              window.ReactNativeWebView.postMessage(JSON.stringify({ event: 'success', data: response }));
            },
            onCancel: function() {
              window.ReactNativeWebView.postMessage(JSON.stringify({ event: 'cancel' }));
            }
          });
        }
      </script>
    </body>
    </html>
  `;

    const handleMessage = (event: any) => {
        try {
            const message = JSON.parse(event.nativeEvent.data);
            if (message.event === 'success') {
                onSuccess(message.data);
            } else {
                onCancel();
            }
        } catch (err) {
            console.error('Paystack message error:', err);
        }
    };

    return (
        <Modal visible={visible} animationType="slide" transparent>
            <View style={styles.overlay}>
                <View style={styles.webviewContainer}>
                    <TouchableOpacity onPress={onCancel} style={styles.closeButton}>
                        <Text style={styles.closeText}>✕</Text>
                    </TouchableOpacity>

                    <WebView
                        originWhitelist={['*']}
                        source={{ html: htmlContent }}
                        javaScriptEnabled
                        onMessage={handleMessage}
                        startInLoadingState
                        renderLoading={() => (
                            <View style={styles.loading}>
                                <ActivityIndicator size="large" color="#000" />
                            </View>
                        )}
                    />
                </View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.4)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    webviewContainer: {
        width: width * 0.95,
        height: height * 0.85,
        backgroundColor: '#fff',
        borderRadius: 12,
        overflow: 'hidden',
        position: 'relative',
    },
    closeButton: {
        position: 'absolute',
        top: 10,
        right: 10,
        zIndex: 10,
        backgroundColor: '#eee',
        borderRadius: 20,
        padding: 6,
    },
    closeText: {
        fontSize: 16,
        fontWeight: 'bold',
    },
    loading: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
});
