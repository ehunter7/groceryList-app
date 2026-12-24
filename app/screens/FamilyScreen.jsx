import React, { useContext, useState } from 'react'
import { Alert, Pressable, ScrollView, Share, View } from 'react-native'
import { Check, House, LogOut, Pencil, RefreshCw, Share as ShareIcon, UserMinus, UserRound } from 'lucide-react-native'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Icon } from '@/components/ui/icon'
import { Input } from '@/components/ui/input'
import { Separator } from '@/components/ui/separator'
import { Text } from '@/components/ui/text'
import { useThemeColors } from '@/lib/theme'
import { cn } from '@/lib/utils'
import spacesApi, { formatCode, isPersonal, spaceLabel } from '../api/spaces'
import AuthContext from '../auth/context'
import Screen from '../components/Screen'
import { useSpace } from '../spaces/SpaceContext'
import { useEditName } from '../spaces/useEditName'
import { promptText } from '../utility/menu'

// Spaces & families: switch spaces, share the current family's invite code, see and
// remove members, leave, and start or join a family.
function FamilyScreen() {
  const colors = useThemeColors()
  const { user } = useContext(AuthContext)
  const { spaces, space, switchSpace } = useSpace()
  const editName = useEditName()
  const [familyName, setFamilyName] = useState('')
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)

  const run = async (action, failTitle) => {
    setBusy(true)
    try {
      return await action()
    } catch (error) {
      Alert.alert(failTitle, error.message || 'Check your connection and try again.')
    } finally {
      setBusy(false)
    }
  }

  const handleCreate = () =>
    run(async () => {
      const id = await spacesApi.createFamily(familyName, user)
      setFamilyName('')
      switchSpace(id)
    }, 'Could not start the family')

  const handleJoin = () =>
    run(async () => {
      const id = await spacesApi.joinWithCode(code, user)
      setCode('')
      switchSpace(id)
      Alert.alert('You joined the family', 'Its recipes, grocery list and meal plan are showing now.')
    }, 'Could not join')

  const shareCode = () =>
    Share.share({
      message: `Join "${space.name}" in our recipe app: open Account → Spaces & families and enter the code ${formatCode(space.inviteCode)}`,
    })

  const resetCode = () =>
    Alert.alert('Get a new invite code?', 'The current code stops working. Members already in the family stay.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'New code', onPress: () => run(() => spacesApi.resetInviteCode(space), 'Could not change the code') },
    ])

  const removeMember = (memberId, name) => {
    const leaving = memberId === user.id
    Alert.alert(
      leaving ? `Leave ${space.name}?` : `Remove ${name}?`,
      leaving
        ? "You'll stop seeing its recipes, grocery list and meal plan. You can rejoin with an invite code."
        : `${name} will stop seeing this family's recipes, list and plan.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: leaving ? 'Leave' : 'Remove',
          style: 'destructive',
          onPress: () => run(() => spacesApi.removeMember(space.id, memberId), 'Could not update the family'),
        },
      ],
    )
  }

  const rename = () =>
    promptText({
      title: 'Family name',
      defaultValue: space.name,
      onSubmit: (name) => run(() => spacesApi.renameSpace(space.id, name), 'Could not rename the family'),
    })

  const members = Object.entries(space?.members ?? {})
    .filter(([id]) => space.memberIds?.includes(id))
    .sort(([a], [b]) => (a === user.id ? -1 : b === user.id ? 1 : 0))

  return (
    <Screen edges={[]}>
      <ScrollView className="flex-1" contentContainerClassName="gap-5 p-4 pb-10" keyboardShouldPersistTaps="handled">
        <Card className="gap-0 overflow-hidden py-0">
          {spaces.map((s, index) => (
            <View key={s.id}>
              {index > 0 ? <Separator /> : null}
              <Pressable
                onPress={() => switchSpace(s.id)}
                accessibilityRole="button"
                accessibilityState={{ selected: s.id === space?.id }}
                className="flex-row items-center gap-3 px-4 py-3.5 active:bg-accent"
              >
                <View className="h-8 w-8 items-center justify-center rounded-md bg-muted">
                  <Icon as={isPersonal(s) ? UserRound : House} size={16} />
                </View>
                <View className="flex-1">
                  <Text className="font-medium">{spaceLabel(s)}</Text>
                  <Text className="text-sm text-muted-foreground">
                    {isPersonal(s)
                      ? 'Only you'
                      : `${s.memberIds.length} ${s.memberIds.length === 1 ? 'member' : 'members'}`}
                  </Text>
                </View>
                {s.id === space?.id ? <Icon as={Check} size={18} /> : null}
              </Pressable>
            </View>
          ))}
        </Card>

        {space && !isPersonal(space) ? (
          <Card>
            <CardHeader>
              <View className="flex-row items-center justify-between">
                <CardTitle>{space.name}</CardTitle>
                <Button size="sm" variant="ghost" onPress={rename}>
                  <Text>Rename</Text>
                </Button>
              </View>
              <CardDescription>Share the invite code so others can join.</CardDescription>
            </CardHeader>
            <CardContent className="gap-4">
              <View className="items-center gap-3 rounded-lg bg-muted py-4">
                <Text className="text-3xl font-bold tracking-widest" selectable>
                  {space.inviteCode ? formatCode(space.inviteCode) : '—'}
                </Text>
                <View className="flex-row gap-2">
                  <Button size="sm" onPress={shareCode} disabled={!space.inviteCode}>
                    <Icon as={ShareIcon} size={14} className="text-primary-foreground" />
                    <Text>Share</Text>
                  </Button>
                  <Button size="sm" variant="outline" onPress={resetCode} disabled={busy}>
                    <Icon as={RefreshCw} size={14} />
                    <Text>New code</Text>
                  </Button>
                </View>
              </View>

              <View className="gap-1">
                <Text className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Members</Text>
                {members.map(([id, member]) => (
                  <View key={id} className="flex-row items-center gap-3 py-1.5">
                    <Icon as={UserRound} size={16} className="text-muted-foreground" />
                    <Text className="flex-1">
                      {member.name}
                      {id === user.id ? ' (you)' : ''}
                    </Text>
                    {space.ownerId === id ? (
                      <Badge variant="secondary">
                        <Text>Owner</Text>
                      </Badge>
                    ) : null}
                    {id !== user.id ? (
                      <Pressable
                        onPress={() => removeMember(id, member.name)}
                        hitSlop={8}
                        accessibilityLabel={`Remove ${member.name}`}
                        className="active:opacity-60"
                      >
                        <Icon as={UserMinus} size={16} className="text-muted-foreground" />
                      </Pressable>
                    ) : (
                      <Pressable
                        onPress={() => editName(space)}
                        hitSlop={8}
                        accessibilityLabel="Edit your name in this family"
                        className="active:opacity-60"
                      >
                        <Icon as={Pencil} size={16} className="text-muted-foreground" />
                      </Pressable>
                    )}
                  </View>
                ))}
              </View>

              <Button variant="outline" onPress={() => removeMember(user.id, user.name)} disabled={busy}>
                <Icon as={LogOut} size={14} className="text-destructive" />
                <Text className="text-destructive">Leave family</Text>
              </Button>
            </CardContent>
          </Card>
        ) : null}

        <Card>
          <CardHeader>
            <CardTitle>Join a family</CardTitle>
            <CardDescription>Enter the invite code someone shared with you.</CardDescription>
          </CardHeader>
          <CardContent className="flex-row gap-2">
            <Input
              value={code}
              onChangeText={setCode}
              placeholder="K7P-4QX"
              placeholderTextColor={colors.mutedForeground}
              autoCapitalize="characters"
              autoCorrect={false}
              returnKeyType="join"
              onSubmitEditing={handleJoin}
              className={cn('flex-1 tracking-widest')}
            />
            <Button onPress={handleJoin} disabled={busy || code.trim().length < 6}>
              <Text>Join</Text>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Start a family</CardTitle>
            <CardDescription>
              A shared space for recipes, a grocery list and a meal plan. Your personal space stays just yours.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex-row gap-2">
            <Input
              value={familyName}
              onChangeText={setFamilyName}
              placeholder="e.g. Hunter Family"
              placeholderTextColor={colors.mutedForeground}
              returnKeyType="done"
              onSubmitEditing={handleCreate}
              className="flex-1"
            />
            <Button onPress={handleCreate} disabled={busy || !familyName.trim()}>
              <Text>Start</Text>
            </Button>
          </CardContent>
        </Card>
      </ScrollView>
    </Screen>
  )
}

export default FamilyScreen
