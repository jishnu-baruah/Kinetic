import { Tabs } from 'expo-router';
import React from 'react';
import { TouchableOpacity, View, Text, StyleSheet, Dimensions } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useNavigation } from '@react-navigation/native';
import { DrawerActions } from '@react-navigation/native';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { router } from 'expo-router';
import HeaderBalanceDisplay from '../../../components/ui/HeaderBalanceDisplay';

// TabBarIcon component with size parameter
function TabBarIcon({ name, color, size = 28 }: { name: keyof typeof Ionicons.glyphMap; color: string; size?: number }) {
  return <Ionicons size={size} name={name} color={color} style={{ marginBottom: -3 }} />;
}

// Header left component for drawer access
function DrawerToggleButton() {
  const navigation = useNavigation();

  return (
    <TouchableOpacity
      onPress={() => navigation.dispatch(DrawerActions.openDrawer())}
      style={{ marginLeft: 16 }}
      activeOpacity={0.7}
    >
      <Ionicons name="menu" size={24} color="#ffffff" />
    </TouchableOpacity>
  );
}

// Custom Tab Bar Component with floating record button
function CustomTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const screenWidth = Dimensions.get('window').width;

  return (
    <View style={styles.tabBarContainer}>
      {/* Main Tab Bar */}
      <View style={styles.tabBar}>
        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key];
          const label = options.tabBarLabel !== undefined
            ? options.tabBarLabel
            : options.title !== undefined
              ? options.title
              : route.name;

          const isFocused = state.index === index;
          const isRecordTab = route.name === 'record';

          // Skip rendering the record tab in the normal tab bar
          if (isRecordTab) return null;

          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });

            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name);
            }
          };

          // Get the appropriate icon
          let iconName: keyof typeof Ionicons.glyphMap = 'circle';
          if (route.name === 'activity') {
            iconName = isFocused ? 'pulse' : 'pulse-outline';
          } else if (route.name === 'marketplace') {
            iconName = isFocused ? 'storefront' : 'storefront-outline';
          } else if (route.name === 'rewards') {
            iconName = isFocused ? 'star' : 'star-outline';
          } else if (route.name === 'profile') {
            iconName = isFocused ? 'person' : 'person-outline';
          }

          // Add extra spacing for marketplace and rewards to accommodate floating button
          const isMarketplace = route.name === 'marketplace';
          const isRewards = route.name === 'rewards';
          const tabStyle = [
            styles.tabItem,
            isMarketplace && styles.marketplaceTab,
            isRewards && styles.rewardsTab
          ];

          return (
            <TouchableOpacity
              key={route.key}
              accessibilityRole="button"
              accessibilityState={isFocused ? { selected: true } : {}}
              accessibilityLabel={options.tabBarAccessibilityLabel}
              testID={options.tabBarTestID}
              onPress={onPress}
              style={tabStyle}
            >
              <TabBarIcon
                name={iconName}
                color={isFocused ? '#9333ea' : '#6b7280'} // Purple active, gray inactive from STYLE.md
              />
              <Text style={[
                styles.tabLabel,
                { color: isFocused ? '#9333ea' : '#6b7280' } // Purple active, gray inactive from STYLE.md
              ]}>
                {label as string}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Floating Record Button */}
      <TouchableOpacity
        style={styles.floatingButton}
        onPress={() => router.push('/drawer/(tabs)/record')}
        activeOpacity={0.8}
      >
        <View style={styles.floatingButtonInner}>
          <Ionicons name="add" size={32} color="#0a0a0f" style={{ fontWeight: 'bold' }} />
        </View>
      </TouchableOpacity>
    </View>
  );
}

export default function TabLayout() {
  return (
    <Tabs
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{
        tabBarActiveTintColor: '#9333ea', // Primary purple from STYLE.md
        tabBarInactiveTintColor: '#6b7280', // Gray-500 from STYLE.md
        headerShown: true,
        headerStyle: {
          backgroundColor: '#0a0a0f', // Main dark background from STYLE.md
          borderBottomColor: '#374151', // Gray-700 border from STYLE.md
          borderBottomWidth: 1,
        },
        headerTintColor: '#ffffff', // White foreground from STYLE.md
        headerTitleStyle: {
          fontWeight: '600',
        },
        headerLeft: () => <DrawerToggleButton />,
        headerRight: () => <HeaderBalanceDisplay compact />,
      }}>
      <Tabs.Screen
        name="activity"
        options={{
          title: 'Activity',
        }}
      />
      <Tabs.Screen
        name="marketplace"
        options={{
          title: 'Marketplace',
        }}
      />
      <Tabs.Screen
        name="record"
        options={{
          title: 'Record',
        }}
      />
      <Tabs.Screen
        name="rewards"
        options={{
          title: 'Rewards',
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBarContainer: {
    position: 'relative',
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#0a0a0f', // Main dark background from STYLE.md
    borderTopColor: '#374151', // Gray-700 border from STYLE.md
    borderTopWidth: 1,
    height: 70,
    paddingBottom: 8,
    paddingTop: 8,
    paddingHorizontal: 16,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
  },
  marketplaceTab: {
    marginRight: 20, // Add extra space to the right of marketplace
  },
  rewardsTab: {
    marginLeft: 20, // Add extra space to the left of rewards
  },
  tabLabel: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 4,
  },
  floatingButton: {
    position: 'absolute',
    top: -25,
    left: '50%',
    marginLeft: -30,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#0a0a0f', // Main dark background from STYLE.md
    shadowColor: '#000000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
    zIndex: 1000,
  },
  floatingButtonInner: {
    width: '100%',
    height: '100%',
    borderRadius: 30,
    backgroundColor: '#9333ea', // Primary purple from STYLE.md
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#0a0a0f', // Dark border matching main background
  },
});
