import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform, Modal, Pressable } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

export interface ReminderCardProps {
    id: string;
    title: string;
    date: string;
    time: string;
    frequency: string;
    color: string;
    description?: string;
    onDelete: () => void;
}

const ReminderCard: React.FC<ReminderCardProps> = ({
    id,
    title,
    date,
    time,
    frequency,
    color,
    description,
    onDelete,
}) => {
    const router = useRouter();
    const [showMenu, setShowMenu] = useState(false);

    const handleEdit = () => {
        setShowMenu(false);
        router.push(`/reminders/edit?id=${id}`);
    };

    const handleDelete = () => {
        setShowMenu(false);
        onDelete();
    };

    return (
        <>
            <TouchableOpacity
                style={[styles.card, { borderLeftColor: color }]}
                activeOpacity={0.7}
            >
                <View style={styles.content}>
                    <View style={styles.header}>
                        <Text style={styles.title} numberOfLines={1}>
                            {title}
                        </Text>
                        <TouchableOpacity
                            onPress={() => setShowMenu(true)}
                            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                        >
                            <Feather name="more-vertical" size={20} color="#8E8E93" />
                        </TouchableOpacity>
                    </View>

                    {description && (
                        <Text style={styles.description} numberOfLines={2}>
                            {description}
                        </Text>
                    )}

                    <View style={styles.details}>
                        <View style={styles.detailItem}>
                            <Feather name="calendar" size={14} color="#8E8E93" />
                            <Text style={styles.detailText}>{date}</Text>
                        </View>
                        <View style={styles.detailItem}>
                            <Feather name="clock" size={14} color="#8E8E93" />
                            <Text style={styles.detailText}>{time}</Text>
                        </View>
                        <View style={styles.detailItem}>
                            <Feather name="repeat" size={14} color="#8E8E93" />
                            <Text style={styles.detailText}>{frequency}</Text>
                        </View>
                    </View>
                </View>
            </TouchableOpacity>

            <Modal
                visible={showMenu}
                transparent
                animationType="fade"
                onRequestClose={() => setShowMenu(false)}
            >
                <Pressable
                    style={styles.modalOverlay}
                    onPress={() => setShowMenu(false)}
                >
                    <View style={styles.menuContainer}>
                        <TouchableOpacity
                            style={styles.menuItem}
                            onPress={handleEdit}
                        >
                            <Feather name="edit-2" size={20} color="#007AFF" />
                            <Text style={styles.menuText}>Edit</Text>
                        </TouchableOpacity>

                        <View style={styles.menuDivider} />

                        <TouchableOpacity
                            style={[styles.menuItem, styles.deleteItem]}
                            onPress={handleDelete}
                        >
                            <Feather name="trash-2" size={20} color="#FF3B30" />
                            <Text style={styles.deleteText}>Delete</Text>
                        </TouchableOpacity>
                    </View>
                </Pressable>
            </Modal>
        </>
    );
};

const styles = StyleSheet.create({
    card: {
        backgroundColor: '#FFFFFF',
        borderRadius: 12,
        marginBottom: 12,
        borderLeftWidth: 4,
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.1,
        shadowRadius: 3,
        elevation: 3,
    },
    content: {
        padding: 16,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    title: {
        fontSize: 17,
        fontWeight: '600',
        color: '#000000',
        flex: 1,
        marginRight: 8,
    },
    description: {
        fontSize: 14,
        color: '#666666',
        marginBottom: 12,
        lineHeight: 20,
    },
    details: {
        flexDirection: 'row',
        justifyContent: 'flex-start',
        flexWrap: 'wrap',
        gap: 12,
    },
    detailItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    detailText: {
        fontSize: 14,
        color: '#8E8E93',
        fontFamily: Platform.OS === 'ios' ? undefined : 'sans-serif',
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.3)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    menuContainer: {
        backgroundColor: '#FFFFFF',
        borderRadius: 14,
        width: '80%',
        maxWidth: 300,
        padding: 8,
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: {
                    width: 0,
                    height: 2,
                },
                shadowOpacity: 0.25,
                shadowRadius: 4,
            },
            android: {
                elevation: 5,
            },
        }),
    },
    menuItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        gap: 12,
    },
    menuText: {
        fontSize: 17,
        color: '#007AFF',
    },
    deleteItem: {
        borderRadius: 8,
    },
    deleteText: {
        fontSize: 17,
        color: '#FF3B30',
    },
    menuDivider: {
        height: 1,
        backgroundColor: '#E5E5EA',
        marginHorizontal: 8,
    },
});

export default ReminderCard; 