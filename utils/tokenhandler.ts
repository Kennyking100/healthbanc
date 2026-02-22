import * as AuthSession from 'expo-auth-session';

export const exchangeGoogleCodeAndGetUser = async (
    code: string,
    codeVerifier: string,
    clientId: string,
    redirectUri: string
) => {
    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
            code,
            client_id: clientId,
            redirect_uri: redirectUri,
            grant_type: 'authorization_code',
            code_verifier: codeVerifier,
        }).toString(),
    });

    const tokenData = await tokenResponse.json();

    if (!tokenResponse.ok) {
        console.error('❌ Token exchange failed:', tokenData);
        throw new Error(tokenData.error || 'Token exchange failed');
    }

    const userInfoResponse = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
        headers: {
            Authorization: `Bearer ${tokenData.access_token}`,
        },
    });

    const user = await userInfoResponse.json();

    return {
        token: tokenData,
        user,
    };
};

