import React from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { useTheme } from '@/context/ThemeContext';
import Header from '@/components/ui/header';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCartOperations } from '@/context/CartContext';
import { CartItem } from '@/context/CartContext';

const PLACEHOLDER_IMAGE = require('@/assets/images/dietician.png');

// Mock data for demonstration
// const order = {
//   id: '1232',
//   date: 'Thursday May 22,2025',
//   vendor: 'Sofresh',
//   itemsTotal: 15000,
//   deliveryFee: 15000,
//   discount: 1,
//   totalAmount: 30000,
//   products: [
//     {
//       name: 'Fitness Trainers',
//       price: 15000,
//       quantity: 1,
//       image: PLACEHOLDER_IMAGE,
//     },
//     {
//       name: 'Fitness Trainers',
//       price: 15000,
//       quantity: 1,
//       image: PLACEHOLDER_IMAGE,
//     },
//   ],
//   address: {
//     name: 'John Doe',
//     address: '48A, Ayorinde close, Admiralty way, Lekki Phase 1, Lagos',
//     phone: '08140192982',
//   },
//   payment: {
//     method: 'Delivery',
//     subtotal: 24110,
//     vat: 2100,
//     deliveryFee: 5100,
//     total: 24110,
//     itemsCount: 4,
//   },
// };

export default function OrderDetailsScreen() {
  const { theme } = useTheme();
  const colors = theme.colors;
  const { order } = useLocalSearchParams();
  const orderData = JSON.parse(order as string);
  const router = useRouter();
  const { addItem } = useCartOperations();

  console.log('order', orderData);
  const firstItem = orderData?.orders?.[0] || {};
  const itemsCount = Array.isArray(orderData?.orders)
    ? orderData.orders.reduce((sum: number, it: any) => sum + (it?.quantity || 0), 0)
    : 0;
  const vendor = firstItem?.vendor || '-';
  const statusColor = orderData?.isSuccessful ? 'green' : 'red';

  const handleBuyAgain = async (item: any) => {
    try {
      // Convert order item to cart item format
      const cartItem: CartItem = {
        id: `${item.planId || item.orderId || Date.now()}-${Math.random()}`,
        planId: item.planId || 0,
        name: item.plan || 'Item',
        price: item.price || 0,
        quantity: item.quantity || 1,
        // Normalize image to URI string or undefined (renderers will handle fallback)
        image: typeof item?.image === 'string' ? item.image : undefined,
        vendor: item.vendor || 'Unknown',
        subscribe: false,
        autoRenew: false,
        chargeIds: [],
        isRenewable: false,
      };

      // Add item to cart
      await addItem(cartItem);

      // Show success message
      Alert.alert(
        'Added to Cart',
        `${item.plan || 'Item'} has been added to your cart`,
        [
          {
            text: 'Continue Shopping',
            style: 'cancel',
          },
          {
            text: 'Go to Checkout',
            onPress: () => router.push('/(pages)/checkout'),
          },
        ]
      );
    } catch (error) {
      console.error('Error adding item to cart:', error);
      Alert.alert('Cart', 'Failed to add item to cart. Please try again.');
    }
  };
  const styles = React.useMemo(() => StyleSheet.create({
    section: {
      backgroundColor: colors.surface,
      borderRadius: 16,
      margin: 16,
      padding: 16,
    },
    row: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: 8,
      alignItems: 'flex-start',
    },
    label: {
      color: colors.textSecondary,
      fontSize: 15,
    },
    value: {
      color: colors.text,
      fontSize: 15,
    },
    valueWrap: {
      flex: 1,
      textAlign: 'right',
      marginLeft: 16,
      flexShrink: 1,
      minWidth: 0,
    },
    bold: {
      fontWeight: 'bold',
    },
    sectionTitle: {
      marginLeft: 16,
      marginTop: 16,
      marginBottom: 4,
      fontWeight: 'bold',
      fontSize: 16,
      color: colors.text,
    },
    productRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 12,
      backgroundColor: colors.surface,
      borderRadius: 12,
      padding: 8,
    },
    productImage: {
      width: 48,
      height: 48,
      borderRadius: 8,
      marginRight: 12,
    },
    productName: {
      fontWeight: 'bold',
      fontSize: 15,
      color: colors.text,
    },
    productPrice: {
      color: colors.text,
      fontSize: 14,
    },
    productQty: {
      color: colors.textSecondary,
      fontSize: 13,
    },
    buyAgainBtn: {
      backgroundColor: colors.primary,
      borderRadius: 8,
      paddingVertical: 6,
      paddingHorizontal: 14,
      marginLeft: 8,
    },
    buyAgainText: {
      color: colors.staticWhite || '#fff',
      fontWeight: 'bold',
      fontSize: 14,
    },
  }), [colors]);
  return (
    <>
      <Header title="Order History" />
      <ScrollView style={{ flex: 1, backgroundColor: colors.white }}>
        <View style={styles.section}>
          <View style={styles.row}>
            <Text style={styles.label}>Order ID</Text>
            <Text style={styles.value}>#{orderData?.transactionId || firstItem?.orderId}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Order Date</Text>
            <Text style={[styles.value, styles.bold]}>{orderData?.dateOfTransaction}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Sold by</Text>
            <Text style={styles.value}>{vendor}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Status</Text>
            <Text style={[styles.value, { color: statusColor }]}>{orderData?.status}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Payment Ref</Text>
            <Text style={[styles.value, styles.valueWrap]} numberOfLines={2} ellipsizeMode="tail">{orderData?.paymentReference}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Items Total</Text>
            <Text style={styles.value}>₦{orderData?.amount?.toLocaleString()}</Text>
          </View>
          <View style={styles.row}>
            <Text style={[styles.label, styles.bold]}>Total Amount</Text>
            <Text style={[styles.value, styles.bold]}>₦{orderData?.amount?.toLocaleString()}</Text>
          </View>
        </View>

        <View style={styles.section}>
          {Array.isArray(orderData?.orders) && orderData.orders.map((item: any, idx: number) => (
            <View key={`${item?.orderId || idx}`} style={styles.productRow}>
              <Image source={PLACEHOLDER_IMAGE} style={styles.productImage} />
              <View style={{ flex: 1 }}>
                <Text style={styles.productName}>{item?.plan || 'Item'}</Text>
                <Text style={styles.productPrice}>₦{(item?.price || 0).toLocaleString()}</Text>
                <Text style={styles.productQty}>Quantity : {item?.quantity || 0}</Text>
                {!!item?.vendor && (
                  <Text style={styles.productQty}>Vendor : {item.vendor}</Text>
                )}
              </View>
              <TouchableOpacity
                style={styles.buyAgainBtn}
                onPress={() => {
                  const planId = item?.planId || item?.productID || item?.orderId;
                  if (planId) {
                    router.push({ pathname: '/product-details', params: { planId: String(planId) } });
                  } else {
                    handleBuyAgain(item);
                  }
                }}
              >
                <Text style={styles.buyAgainText}>Buy Again</Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>

        <Text style={styles.sectionTitle}>Delivery Address</Text>
        <View style={styles.section}>
          <Text style={styles.bold}>{orderData?.customerName}</Text>
          <Text>{orderData?.deliveryAddress || '—'}</Text>
          {!!orderData?.phoneNumber && <Text>{orderData.phoneNumber}</Text>}
        </View>

        <Text style={styles.sectionTitle}>Payment method <Text style={styles.value}>{orderData?.paymentType}</Text></Text>
        <View style={styles.section}>
          <View style={styles.row}>
            <Text>Subtotal ({itemsCount} items)</Text>
            <Text>₦{orderData?.amount?.toLocaleString()}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.bold}>Total:</Text>
            <Text style={styles.bold}>₦{orderData?.amount?.toLocaleString()}</Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Customer</Text>
        <View style={styles.section}>
          <View style={styles.row}>
            <Text style={styles.label}>Name</Text>
            <Text style={styles.value}>{orderData?.customerName}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Email</Text>
            <Text style={styles.value}>{orderData?.email}</Text>
          </View>
          {!!orderData?.phoneNumber && (
            <View style={styles.row}>
              <Text style={styles.label}>Phone</Text>
              <Text style={styles.value}>{orderData?.phoneNumber}</Text>
            </View>
          )}
        </View>
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  section: {
    backgroundColor: '#F7F8FA',
    borderRadius: 16,
    margin: 16,
    padding: 16,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  label: {
    color: '#888',
    fontSize: 15,
  },
  value: {
    color: '#222',
    fontSize: 15,
  },
  bold: {
    fontWeight: 'bold',
  },
  sectionTitle: {
    marginLeft: 16,
    marginTop: 16,
    marginBottom: 4,
    fontWeight: 'bold',
    fontSize: 16,
  },
  productRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 8,
  },
  productImage: {
    width: 48,
    height: 48,
    borderRadius: 8,
    marginRight: 12,
  },
  productName: {
    fontWeight: 'bold',
    fontSize: 15,
  },
  productPrice: {
    color: '#222',
    fontSize: 14,
  },
  productQty: {
    color: '#888',
    fontSize: 13,
  },
  buyAgainBtn: {
    backgroundColor: '#0057FF',
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 14,
    marginLeft: 8,
  },
  buyAgainText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14,
  },
});
