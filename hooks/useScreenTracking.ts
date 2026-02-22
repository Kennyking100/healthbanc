import { useUserData } from "@/context/UserContext";
import { useEffect } from "react";

export const useScreenTracking = (screenName: string) => {
    const { trackScreenView } = useUserData();

    useEffect(() => {
        // Track when the screen is mounted
        trackScreenView(screenName);
    }, [screenName]);
};