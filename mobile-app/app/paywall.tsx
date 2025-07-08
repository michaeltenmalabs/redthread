import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';

export default function PaywallScreen() {
  const router = useRouter();

  const handleSubscribe = (plan: 'monthly' | 'yearly') => {
    // Handle subscription logic here
    console.log(`Subscribe to ${plan} plan`);
    // After successful payment, navigate to dashboard
    router.push('/dashboard');
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.title}>Unlock Your Career Potential</Text>
          <Text style={styles.subtitle}>
            Get unlimited access to AI-powered career analysis and insights
          </Text>
        </View>

        <View style={styles.featuresContainer}>
          <FeatureRow 
            icon="✓" 
            title="Unlimited Resume Analysis" 
            description="ATS optimization, scoring, and improvement suggestions"
          />
          <FeatureRow 
            icon="✓" 
            title="Job Posting Analysis" 
            description="Red flag detection, compensation insights, and interview prep"
          />
          <FeatureRow 
            icon="✓" 
            title="Contract Review" 
            description="Legal clause analysis and risk assessment"
          />
          <FeatureRow 
            icon="✓" 
            title="Expert Career Insights" 
            description="Personalized recommendations based on your profile"
          />
          <FeatureRow 
            icon="✓" 
            title="Priority Support" 
            description="Get help when you need it most"
          />
        </View>

        <View style={styles.pricingContainer}>
          <PricingPlan
            title="Monthly"
            price="$19.99"
            period="per month"
            description="Perfect for active job seekers"
            onPress={() => handleSubscribe('monthly')}
            isPopular={false}
          />
          
          <PricingPlan
            title="Yearly"
            price="$99.99"
            period="per year"
            description="Best value - Save 58%"
            onPress={() => handleSubscribe('yearly')}
            isPopular={true}
          />
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>
            Cancel anytime. 7-day free trial included.
          </Text>
          <TouchableOpacity 
            style={styles.restoreButton}
            onPress={() => {/* Handle restore purchases */}}
          >
            <Text style={styles.restoreText}>Restore Purchases</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function FeatureRow({ icon, title, description }: { 
  icon: string; 
  title: string; 
  description: string;
}) {
  return (
    <View style={styles.featureRow}>
      <Text style={styles.featureIcon}>{icon}</Text>
      <View style={styles.featureContent}>
        <Text style={styles.featureTitle}>{title}</Text>
        <Text style={styles.featureDescription}>{description}</Text>
      </View>
    </View>
  );
}

function PricingPlan({ 
  title, 
  price, 
  period, 
  description, 
  onPress, 
  isPopular 
}: {
  title: string;
  price: string;
  period: string;
  description: string;
  onPress: () => void;
  isPopular: boolean;
}) {
  return (
    <TouchableOpacity 
      style={[styles.pricingPlan, isPopular && styles.popularPlan]}
      onPress={onPress}
    >
      {isPopular && (
        <View style={styles.popularBadge}>
          <Text style={styles.popularBadgeText}>Most Popular</Text>
        </View>
      )}
      <Text style={styles.planTitle}>{title}</Text>
      <View style={styles.priceContainer}>
        <Text style={styles.price}>{price}</Text>
        <Text style={styles.period}>{period}</Text>
      </View>
      <Text style={styles.planDescription}>{description}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
  },
  header: {
    alignItems: 'center',
    paddingTop: 60,
    paddingBottom: 40,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1e293b',
    textAlign: 'center',
    marginBottom: 12,
  },
  subtitle: {
    fontSize: 16,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 24,
  },
  featuresContainer: {
    marginBottom: 40,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  featureIcon: {
    fontSize: 20,
    color: '#22c55e',
    marginRight: 16,
    width: 24,
  },
  featureContent: {
    flex: 1,
  },
  featureTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 4,
  },
  featureDescription: {
    fontSize: 14,
    color: '#64748b',
    lineHeight: 20,
  },
  pricingContainer: {
    gap: 16,
    marginBottom: 40,
  },
  pricingPlan: {
    backgroundColor: '#f8fafc',
    paddingVertical: 24,
    paddingHorizontal: 20,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#e2e8f0',
    position: 'relative',
  },
  popularPlan: {
    backgroundColor: '#dbeafe',
    borderColor: '#2563eb',
  },
  popularBadge: {
    position: 'absolute',
    top: -8,
    left: 20,
    backgroundColor: '#2563eb',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  popularBadgeText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },
  planTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 8,
  },
  priceContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 8,
  },
  price: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#2563eb',
  },
  period: {
    fontSize: 16,
    color: '#64748b',
    marginLeft: 4,
  },
  planDescription: {
    fontSize: 14,
    color: '#64748b',
  },
  footer: {
    alignItems: 'center',
    paddingBottom: 40,
  },
  footerText: {
    fontSize: 14,
    color: '#64748b',
    textAlign: 'center',
    marginBottom: 16,
  },
  restoreButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  restoreText: {
    fontSize: 14,
    color: '#2563eb',
    fontWeight: '500',
  },
});