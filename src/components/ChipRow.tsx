import {ReactNode} from "react";
import {Platform, ScrollView, View} from "react-native";


export default function ChipRow({ gap= 8, children }:{gap?: number; children: ReactNode}){
    if(Platform.OS === 'web'){
        return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap}}>{children}</View>;
    }

    return (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={ {gap}} keyboardShouldPersistTaps="handled">
            {children}
        </ScrollView>
    )
}