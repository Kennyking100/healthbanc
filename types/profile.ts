export interface HealthDetailDTO {
    weight: string;
    height: string;
    allergies: string;
}

export interface UserProfile {
    referralCode: string;
    profileImageURL: string;
    firstName: string;
    lastName: string;
    email: string;
    phoneNumber: string;
    address: string;
    state: string;
    dateOfBirth: string;
    createdAt: string;
    healthDetailDTO: HealthDetailDTO;
} 