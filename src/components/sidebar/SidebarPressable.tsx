import { useState, type ReactNode } from 'react';
import { Pressable, View, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';

type Props = Omit<PressableProps, 'style' | 'children'> & {
    children: ReactNode;
    /** Layout and look of the row. Applied to a plain View, so it always works. */
    style?: StyleProp<ViewStyle>;
    /** Extra style while the finger is down. */
    pressedStyle?: StyleProp<ViewStyle>;
};

/**
 * Pressable without a function style.
 * The Pressable only handles touches; all styling lives on the inner View.
 */
export function SidebarPressable({
    children,
    style,
    pressedStyle,
    onPressIn,
    onPressOut,
    ...rest
}: Props) {
    const [pressed, setPressed] = useState(false);

    return (
        <Pressable
            {...rest}
            onPressIn={(event) => {
                setPressed(true);
                onPressIn?.(event);
            }}
            onPressOut={(event) => {
                setPressed(false);
                onPressOut?.(event);
            }}
        >
            <View style={[style, pressed ? pressedStyle : null]}>{children}</View>
        </Pressable>
    );
}