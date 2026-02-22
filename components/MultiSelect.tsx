const MultiSelectOptionButton = ({ question, option, goalId }) => {
    const questionKey = `${goalId}_${question.id}`;
    const isSelected = isOptionSelectedInMultiSelect(questionKey, option.id);
    const isOther = ['others', 'other'].includes(option.optionText.toLowerCase());

    return (
        <View key={option.id}>
            <TouchableOpacity
                style={[
                    styles.optionButton,
                    isSelected && styles.optionButtonSelected,
                ]}
                onPress={() => {
                    handleMultiSelectAnswer(questionKey, option.id, isOther);
                }}
            >
                <View
                    style={[
                        styles.checkbox,
                        isSelected && styles.checkboxSelected,
                    ]}
                >
                    {isSelected && <View style={styles.checkboxInner} />}
                </View>
                <Text
                    style={[
                        styles.optionText,
                        isSelected && styles.optionTextSelected,
                    ]}
                >
                    {option.optionText}
                </Text>
            </TouchableOpacity>

            {/* Show TextInput if "Others" is selected */}
            {isOther && isSelected && (
                <View style={{ paddingHorizontal: 12, marginTop: 8 }}>
                    <TextInput
                        style={styles.otherInput}
                        placeholder="Please specify"
                        value={otherInputs[questionKey] || ''}
                        onChangeText={(text) => {
                            setOtherInputs(prev => ({
                                ...prev,
                                [questionKey]: text,
                            }));

                            // Update the answer with the new text
                            const currentSelections = multiSelectAnswers[questionKey] || [];
                            saveAnswer(goalId, question.id, currentSelections, text);
                        }}
                    />
                </View>
            )}
        </View>
    );
};