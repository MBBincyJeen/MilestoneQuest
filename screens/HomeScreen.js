import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Modal,
  TextInput,
} from 'react-native';
import { supabase } from '../supabase';
import { format } from 'date-fns';
import { DatePickerModal } from 'react-native-paper-dates';

// Custom button component - Refined for a cleaner look
const CustomButton = ({ title, onPress, style, textStyle }) => (
  <TouchableOpacity style={[styles.customButton, style]} onPress={onPress}>
    <Text style={[styles.customButtonText, textStyle]}>{title}</Text>
  </TouchableOpacity>
);

export default function HomeScreen({ session, navigation }) {
  const [user, setUser] = useState(null);
  const [goals, setGoals] = useState([]);

  // Add goal modal
  const [modalVisible, setModalVisible] = useState(false);

  // Edit goal modal
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editGoal, setEditGoal] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');

  // Add goal fields
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [targetDate, setTargetDate] = useState(new Date());
  const [datePickerVisible, setDatePickerVisible] = useState(false);

  useEffect(() => {
    fetchUser();
    fetchGoals();
    const unsubscribe = navigation.addListener('focus', fetchGoals);
    return unsubscribe;
  }, [session, navigation]);

  // Fetch user info for greeting
  const fetchUser = async () => {
    const { data } = await supabase
      .from('profiles')
      .select('name, email')
      .eq('id', session.user.id)
      .single();
    setUser(data);
  };

  // Fetch goals and calculate progress updating main goal based on micro goals
  const fetchGoals = async () => {
    const { data: goalsData, error } = await supabase
      .from('goals')
      .select('*')
      .eq('user_id', session.user.id)
      .order('created_at', { ascending: false });

    if (error) {
      Alert.alert('Error', error.message);
      return;
    }

    const goalsWithProgress = await Promise.all(
      (goalsData || []).map(async (goal) => {
        const { data: microGoals, error: microError } = await supabase
          .from('micro_goals')
          .select('completed')
          .eq('goal_id', goal.id);

        if (microError) {
          Alert.alert('Error', microError.message);
          return goal;
        }

        const total = microGoals.length;
        const completed = microGoals.filter(mg => mg.completed).length;
        const progress = total > 0 ? Math.round((completed / total) * 100) : 0;

        if (total > 0 && completed === total && goal.progress !== 100) {
          await supabase
            .from('goals')
            .update({ progress: 100 })
            .eq('id', goal.id);
          return { ...goal, progress: 100 };
        }

        if (total > 0 && completed < total && goal.progress === 100) {
          await supabase
            .from('goals')
            .update({ progress: 0 })
            .eq('id', goal.id);
          return { ...goal, progress: 0 };
        }

        return { ...goal, progress };
      })
    );

    setGoals(goalsWithProgress);
  };

  // Add new goal
  const addGoal = async () => {
    if (!title.trim()) return Alert.alert('Missing Title', 'Enter a goal title.');

    const { data, error } = await supabase
      .from('goals')
      .insert([
        {
          title: title.trim(),
          description: description.trim(),
          target_date: targetDate.toISOString(),
          user_id: session.user.id,
          progress: 0,
        },
      ])
      .select();

    if (error) return Alert.alert('Error', error.message);

    setGoals([data[0], ...goals]);
    setModalVisible(false);
    setTitle('');
    setDescription('');
    setTargetDate(new Date());
  };

  // Delete goal with confirmation
  const deleteGoal = async (goal) => {
    Alert.alert('Delete Goal?', 'This cannot be undone. All micro-goals will also be deleted.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await supabase.from('micro_goals').delete().eq('goal_id', goal.id); // Delete micro goals too
          await supabase.from('goals').delete().eq('id', goal.id);
          fetchGoals();
        },
      },
    ]);
  };

  // Toggle main goal completion:
  // update main goal's progress and set all its micro goals completed accordingly
  const toggleGoalCompletion = async (goal) => {
    const newCompleted = goal.progress !== 100; // toggle boolean

    await supabase
      .from('goals')
      .update({ progress: newCompleted ? 100 : 0 })
      .eq('id', goal.id);

    await supabase
      .from('micro_goals')
      .update({ completed: newCompleted })
      .eq('goal_id', goal.id);

    fetchGoals();
  };

  // Open edit modal
  const openEditModal = (goal) => {
    setEditGoal(goal);
    setEditTitle(goal.title);
    setEditDescription(goal.description);
    setEditModalVisible(true);
  };

  // Update goal details
  const updateGoal = async () => {
    if (!editTitle.trim()) return Alert.alert('Missing Title', 'Goal title cannot be empty.');

    await supabase
      .from('goals')
      .update({
        title: editTitle.trim(),
        description: editDescription.trim(),
      })
      .eq('id', editGoal.id);

    setEditModalVisible(false);
    fetchGoals();
  };

  // Render each goal card
  const renderGoal = ({ item }) => {
    const isCompleted = item.progress === 100;

    return (
      <View style={styles.goalCardWrapper}>
        <View style={styles.goalContentContainer}>
          {/* Checkbox */}
          <TouchableOpacity
            style={[styles.checkbox, { borderColor: isCompleted ? styles.colors.primary : styles.colors.secondary }]}
            onPress={() => toggleGoalCompletion(item)}
            activeOpacity={0.7}
          >
            <Text style={[styles.checkboxIcon, { color: styles.colors.primary }]}>
              {isCompleted ? '✓' : ''}
            </Text>
          </TouchableOpacity>

          {/* Goal content */}
          <TouchableOpacity
            style={styles.goalCard}
            onPress={() => navigation.navigate('GoalDetails', { goal: item })}
          >
            <Text style={[styles.goalTitle, isCompleted && styles.strikethroughText]}>
              {item.title}
            </Text>
            <Text style={styles.goalDate}>
              Target: {format(new Date(item.target_date), 'dd MMM yyyy')}
            </Text>

            <View style={styles.progressBar}>
              <View
                style={[
                  styles.progressFill,
                  { width: `${item.progress}%`, backgroundColor: isCompleted ? styles.colors.primary : styles.colors.accent },
                ]}
              />
            </View>
            <Text style={styles.progressText}>{item.progress}%</Text>
          </TouchableOpacity>
        </View>

        {/* Edit + Delete Buttons */}
        <View style={styles.actionRow}>
          <CustomButton
            title="Edit"
            onPress={() => openEditModal(item)}
            style={styles.editButton}
            textStyle={styles.actionButtonText}
          />
          <CustomButton
            title="Delete"
            onPress={() => deleteGoal(item)}
            style={styles.deleteButton}
            textStyle={styles.actionButtonText}
          />
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.mainTitle}>MilestoneQuest</Text>
        <View style={styles.headerRight}>
          <Text style={styles.welcomeText}>
            Hello, {user?.name || user?.email || 'User'}
          </Text>
          <CustomButton
            title="Logout"
            onPress={() =>
              Alert.alert('Logout', 'Are you sure you want to log out?', [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'Logout',
                  style: 'destructive',
                  onPress: async () => {
                    await supabase.auth.signOut();
                    navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
                  },
                },
              ])
            }
            style={styles.logoutButton}
            textStyle={styles.logoutButtonText}
          />
        </View>
      </View>

      {/* Goals List */}
      <FlatList
        data={goals}
        keyExtractor={(item) => item.id.toString()}
        renderItem={renderGoal}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={() => (
          <Text style={styles.emptyListText}>No goals yet. Tap '+' to add one!</Text>
        )}
      />

      {/* Floating Add Button */}
      <TouchableOpacity style={styles.floatingButton} onPress={() => setModalVisible(true)}>
        <Text style={styles.floatingButtonText}>+</Text>
      </TouchableOpacity>

      {/* Add Goal Modal */}
      <Modal visible={modalVisible} transparent animationType="fade">
        <View style={styles.modalContainer}>
          <View style={styles.modalView}>
            <Text style={styles.modalTitle}>Add New Goal</Text>

            <TextInput
              placeholder="Goal Title"
              placeholderTextColor={styles.colors.placeholder}
              style={styles.input}
              value={title}
              onChangeText={setTitle}
            />

            <TextInput
              placeholder="Description (optional)"
              placeholderTextColor={styles.colors.placeholder}
              style={[styles.input, { height: 80 }]}
              value={description}
              onChangeText={setDescription}
              multiline
            />

            <TouchableOpacity
              style={styles.datePickerButton}
              onPress={() => setDatePickerVisible(true)}
            >
              <Text style={styles.datePickerButtonText}>
                Target Date: {format(new Date(targetDate), 'dd MMM yyyy')}
              </Text>
            </TouchableOpacity>

            <DatePickerModal
              locale="en"
              mode="single"
              visible={datePickerVisible}
              onDismiss={() => setDatePickerVisible(false)}
              date={targetDate}
              onConfirm={(params) => {
                setTargetDate(params.date);
                setDatePickerVisible(false);
              }}
            />

            <CustomButton title="Save Goal" onPress={addGoal} style={{ marginTop: 15 }} />

            <CustomButton
              title="Cancel"
              onPress={() => {
                setModalVisible(false);
                // Reset fields on cancel
                setTitle('');
                setDescription('');
                setTargetDate(new Date());
              }}
              style={styles.cancelButton}
            />
          </View>
        </View>
      </Modal>

      {/* Edit Goal Modal */}
      <Modal visible={editModalVisible} transparent animationType="fade">
        <View style={styles.modalContainer}>
          <View style={styles.modalView}>
            <Text style={styles.modalTitle}>Edit Goal</Text>

            <TextInput
              style={styles.input}
              value={editTitle}
              onChangeText={setEditTitle}
              placeholder="Goal Title"
              placeholderTextColor={styles.colors.placeholder}
            />

            <TextInput
              style={[styles.input, { height: 80 }]}
              value={editDescription}
              onChangeText={setEditDescription}
              placeholder="Description"
              placeholderTextColor={styles.colors.placeholder}
              multiline
            />

            <CustomButton title="Update Goal" onPress={updateGoal} style={{ marginTop: 15 }} />

            <CustomButton
              title="Cancel"
              onPress={() => setEditModalVisible(false)}
              style={styles.cancelButton}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}

// STYLES - REFINED FOR PROFESSIONALISM AND ALIGNMENT
const styles = StyleSheet.create({
  colors: {
    primary: '#2980B9', // Strong Blue (Save/Main actions)
    secondary: '#34495E', // Dark Slate (Text/Headers)
    accent: '#27AE60', // Emerald Green (Progress/Success)
    warning: '#F39C12', // Orange (Edit)
    danger: '#E74C3C', // Red (Delete)
    background: '#F4F7F9', // Light Background
    card: '#FFFFFF',
    border: '#DCE4EC',
    placeholder: '#95A5A6',
  },
  container: { flex: 1, backgroundColor: '#F4F7F9', paddingVertical: 20, paddingHorizontal: 15 },
  
  // Header Styles
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 25,
    paddingHorizontal: 5,
  },
  mainTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#34495E',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  welcomeText: {
    fontSize: 14,
    color: '#7F8C8D',
    marginRight: 10,
    fontWeight: '500',
  },
  logoutButton: {
    backgroundColor: '#BDC3C7',
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  logoutButtonText: {
    color: '#2C3E50',
    fontWeight: '600',
    fontSize: 12,
  },

  // Goal Card Styles
  listContent: {
    paddingBottom: 100, // Ensure space for floating button
  },
  goalCardWrapper: {
    backgroundColor: '#fff',
    borderRadius: 12,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    padding: 15,
  },
  goalContentContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingBottom: 10,
  },
  goalCard: {
    flex: 1, // Take up remaining space
    marginLeft: 15,
  },
  checkbox: {
    width: 28,
    height: 28,
    borderWidth: 2,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
    marginTop: 2, // Align with the start of the title
  },
  checkboxIcon: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  goalTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#34495E',
  },
  strikethroughText: {
    textDecorationLine: 'line-through',
    color: '#95A5A6',
    fontWeight: '500',
  },
  goalDate: {
    marginTop: 4,
    marginBottom: 8,
    color: '#7F8C8D',
    fontSize: 13,
  },
  progressBar: {
    height: 6,
    backgroundColor: '#EAECEE',
    borderRadius: 3,
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  progressText: {
    alignSelf: 'flex-end',
    marginTop: 5,
    fontSize: 12,
    fontWeight: '600',
    color: '#7F8C8D',
  },

  // Action Row (Edit/Delete)
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F4F7F9', // Subtle separator
    marginTop: 5,
    gap: 8, // Use gap for spacing between buttons
  },
  editButton: {
    backgroundColor: '#F39C12', // Warning color
    paddingVertical: 5,
    paddingHorizontal: 15,
    borderRadius: 6,
  },
  deleteButton: {
    backgroundColor: '#E74C3C', // Danger color
    paddingVertical: 5,
    paddingHorizontal: 15,
    borderRadius: 6,
  },
  actionButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 13,
  },

  // Floating Button
  floatingButton: {
    position: 'absolute',
    bottom: 30,
    right: 30,
    backgroundColor: '#2980B9', // Primary Blue
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 8,
  },
  floatingButtonText: {
    fontSize: 30,
    lineHeight: 30, // Adjust line height for perfect centering
    color: 'white',
    fontWeight: '300', // Lighter weight looks cleaner
  },

  // Modal Styles
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.6)', // Darker overlay
  },
  modalView: {
    width: '90%',
    backgroundColor: '#fff',
    padding: 25,
    borderRadius: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 20,
    color: '#34495E',
    textAlign: 'center',
  },
  input: {
    backgroundColor: '#F7F9FC', // Very light background for input
    borderWidth: 1,
    borderRadius: 10,
    borderColor: '#DCE4EC',
    padding: 15,
    marginBottom: 12,
    fontSize: 16,
    color: '#34495E',
  },
  datePickerButton: {
    padding: 15,
    backgroundColor: '#ECF0F1',
    borderRadius: 10,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#DCE4EC',
  },
  datePickerButtonText: {
    fontSize: 16,
    color: '#34495E',
    fontWeight: '500',
  },
  customButton: {
    padding: 15,
    backgroundColor: '#2980B9', // Primary Blue
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 8, // Added margin bottom for spacing
  },
  customButtonText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16,
  },
  cancelButton: {
    backgroundColor: '#95A5A6', // Soft grey for cancel
    marginTop: 2, // Less space above cancel button
  },
  emptyListText: {
    textAlign: 'center',
    marginTop: 50,
    fontSize: 16,
    color: '#7F8C8D',
    fontStyle: 'italic',
  }
});