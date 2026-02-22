import React from 'react';
import { View } from 'react-native';
import Svg, { Path, Circle, Defs, ClipPath } from 'react-native-svg';

const ShapeWallet = ({ width = 300, height = 180 }) => {
    return (
        <View>
            <Svg width={width} height={height} viewBox="0 0 300 180">
                <Defs>
                    {/* Define clipping path for the blue shape */}
                    <ClipPath id="blueShapeClip">
                        <Path
                            d="M20 20 
                 L200 20 
                 Q220 20 220 40
                 L220 65
                 C220 55, 230 50, 240 55
                 C250 60, 255 70, 250 80
                 C255 90, 250 100, 240 105
                 C230 110, 220 105, 220 95
                 L220 120
                 Q220 140 200 140
                 L40 140
                 Q20 140 20 120
                 Z"
                        />
                    </ClipPath>
                </Defs>

                {/* Blue main shape */}
                <Path
                    d="M20 20 
             L200 20 
             Q220 20 220 40
             L220 65
             C220 55, 230 50, 240 55
             C250 60, 255 70, 250 80
             C255 90, 250 100, 240 105
             C230 110, 220 105, 220 95
             L220 120
             Q220 140 200 140
             L40 140
             Q20 140 20 120
             Z"
                    fill="#1e40af"
                />

                {/* Green circles positioned to fit the cutout */}
                <Circle cx="240" cy="60" r="32" fill="#15803d" />
                <Circle cx="250" cy="100" r="38" fill="#15803d" />
            </Svg>
        </View>
    );
};

export default ShapeWallet;