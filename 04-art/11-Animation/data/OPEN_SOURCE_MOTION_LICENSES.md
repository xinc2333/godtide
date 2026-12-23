# 动作素材许可与重定向映射

三套源包均按 [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/) 公开，已核对包内 License.txt。保留作者署名供追溯。仅提取动作数据，不分发源包、模型或材质。

首次运行 python -B -X utf8 04-art/11-Animation/tools/export_motion.py --download。源包位于 .cache/motion，后续省略 --download 可离线重建。依赖 Python、NumPy 和 SciPy。

## KayKit-Character-Animations-Free-1.1

- 作者为 [Kay Lousberg](https://kaylousberg.itch.io/kaykit-character-animations)，按 CC0 1.0 贡献至公有领域。
- [镜像下载](https://media.githubusercontent.com/media/MightyBubble/Ludots-Assets/main/animations/KayKit-Character-Animations-Free-1.1.zip)
- SHA-256 为 65882f31f905ad2e953819648a59287cdeab8f623908d5ef701971d3758be20f
- 映射到 A002、A005、A006、A007、A011、A012、A013、A015、A022、A024、A026、A028、A029、A030、A031、A033、A035、A037、A038、A039、A040、A041、A042、A043、A044、A045、A047、A048、A049、A051、A052、A053、A054、A056、A059、A060、A065、A067、A068、A071、A072、A073、A074、A075、A076、A077、A078、A079、A080、A084、A087、A089、A093、A096、A098、A099、A102、A103、A104、A106、A107

## Quaternius-Universal-Animation-Library-Standard

- 作者为 [@Quaternius](https://quaternius.itch.io/universal-animation-library)，按 CC0 1.0 贡献至公有领域。
- [镜像下载](https://media.githubusercontent.com/media/MightyBubble/Ludots-Assets/main/animations/Quaternius-Universal-Animation-Library-Standard.zip)
- SHA-256 为 cc73fc4e495b82958207316596317a3f40b9fa38065bde1027937452da537724
- 映射到 A001、A003、A004、A014、A023、A036、A046、A050、A055、A057、A058、A064、A066、A069、A070、A083、A086、A087、A090、A094、A097、A108

## Quaternius-Universal-Animation-Library-2-Standard

- 作者为 [@Quaternius](https://quaternius.itch.io/universal-animation-library-2)，按 CC0 1.0 贡献至公有领域。
- [镜像下载](https://media.githubusercontent.com/media/MightyBubble/Ludots-Assets/main/animations/Quaternius-Universal-Animation-Library-2-Standard.zip)
- SHA-256 为 4008ea208a604773a2b2177d965f0f5d3195498b5bf838c3f5785d68e95f2a68
- 映射到 A008、A009、A010、A016、A017、A018、A019、A020、A021、A025、A027、A032、A034、A061、A062、A063、A081、A082、A085、A088、A091、A092、A095、A100、A101、A105

## 逐通道来源

以秒记录源时长。等间隔采样，局部四元数经球面插值后沿层级正向求解。输出相对绑定姿势的旋转向量、髋部位移与归一化肢端轨迹。双源组合从次源取躯干以上的旋转和肢端轨迹。

| ID | 原始文件 | 动作 | 时长 | 帧数 |
|---|---|---|---|---|
| A001 | UAL1_Standard.glb | U.Idle_Loop | 2.500 | 61 |
| A002 | Rig_Medium_CombatMelee.glb | K.Melee_Unarmed_Idle | 1.067 | 27 |
| A003 | UAL1_Standard.glb | U.Walk_Loop | 1.333 | 33 |
| A004 | UAL1_Standard.glb | U.Sprint_Loop | 0.667 | 17 |
| A005 | Rig_Medium_MovementAdvanced.glb | K.Walking_Backwards | 1.067 | 27 |
| A006 | Rig_Medium_MovementAdvanced.glb | K.Running_Strafe_Left | 0.800 | 20 |
| A007 | Rig_Medium_MovementBasic.glb | K.Running_B | 0.800 | 20 |
| A008 | UAL2_Standard.glb | V.Slide_Start | 0.833 | 21 |
| A009 | UAL2_Standard.glb | V.Slide_Exit | 0.500 | 16 |
| A010 | UAL2_Standard.glb | V.Melee_Hook_Rec | 0.600 | 16 |
| A011 | Rig_Medium_MovementAdvanced.glb | K.Dodge_Forward | 0.400 | 16 |
| A012 | Rig_Medium_MovementAdvanced.glb | K.Dodge_Backward | 0.400 | 16 |
| A013 | Rig_Medium_MovementAdvanced.glb | K.Dodge_Right | 0.400 | 16 |
| A014 | UAL1_Standard.glb | U.Roll | 1.467 | 36 |
| A015 | Rig_Medium_General.glb | K.Hit_A | 0.667 | 17 |
| A016 | UAL2_Standard.glb | V.Hit_Knockback | 0.833 | 21 |
| A017 | UAL2_Standard.glb | V.LayToIdle | 1.533 | 38 |
| A018 | UAL2_Standard.glb | V.Consume | 1.333 | 33 |
| A019 | UAL2_Standard.glb | V.Sword_Regular_A | 0.433 | 16 |
| A020 | UAL2_Standard.glb | V.Sword_Regular_B | 0.533 | 16 |
| A021 | UAL2_Standard.glb | V.Sword_Regular_C | 2.000 | 49 |
| A022 | Rig_Medium_CombatMelee.glb | K.Melee_2H_Idle | 1.067 | 27 |
| A023 | UAL1_Standard.glb | U.Sword_Attack | 1.533 | 38 |
| A024 | Rig_Medium_CombatMelee.glb | K.Melee_2H_Attack_Chop | 1.633 | 40 |
| A025 | UAL2_Standard.glb | V.Sword_Dash | 1.567 | 39 |
| A026 | Rig_Medium_CombatMelee.glb | K.Melee_2H_Attack_Slice | 1.100 | 27 |
| A027 | UAL2_Standard.glb | V.Sword_Block | 1.233 | 31 |
| A028 | Rig_Medium_CombatMelee.glb | K.Melee_1H_Attack_Slice_Diagonal | 1.000 | 25 |
| A029 | Rig_Medium_CombatMelee.glb | K.Melee_Block_Attack | 1.067 | 27 |
| A030 | Rig_Medium_CombatMelee.glb | K.Melee_2H_Attack_Stab | 1.600 | 39 |
| A031 | Rig_Medium_CombatMelee.glb | K.Melee_1H_Attack_Jump_Chop | 1.333 | 33 |
| A032 | UAL2_Standard.glb | V.Sword_Heavy_Combo | 4.333 | 64 |
| A033 | Rig_Medium_CombatMelee.glb | K.Melee_1H_Attack_Slice_Horizontal | 1.367 | 34 |
| A034 | UAL2_Standard.glb | V.Melee_Hook | 0.467 | 16 |
| A035 | Rig_Medium_CombatMelee.glb | K.Melee_2H_Attack_Spin | 2.400 | 59 |
| A036 | UAL1_Standard.glb | U.Punch_Cross | 1.000 | 25 |
| A037 | Rig_Medium_CombatRanged.glb | K.Ranged_1H_Shoot | 1.067 | 27 |
| A038 | Rig_Medium_CombatRanged.glb | K.Ranged_2H_Shooting | 1.067 | 27 |
| A039 | Rig_Medium_CombatRanged.glb | K.Ranged_2H_Shoot | 1.067 | 27 |
| A040 | Rig_Medium_CombatRanged.glb | K.Ranged_Bow_Aiming_Idle | 1.833 | 45 |
| A041 | Rig_Medium_CombatRanged.glb | K.Ranged_Bow_Release | 1.333 | 33 |
| A042 | Rig_Medium_CombatRanged.glb | K.Ranged_Bow_Release_Up | 1.367 | 34 |
| A043 | Rig_Medium_MovementAdvanced.glb | K.Running_HoldingRifle | 0.800 | 20 |
| A044 | Rig_Medium_CombatRanged.glb | K.Ranged_1H_Shooting | 1.600 | 39 |
| A045 | Rig_Medium_CombatMelee.glb | K.Melee_Block_Hit | 1.067 | 27 |
| A046 | UAL1_Standard.glb | U.Pistol_Shoot | 0.633 | 16 |
| A047 | Rig_Medium_General.glb | K.Throw | 1.367 | 34 |
| A048 | Rig_Medium_CombatRanged.glb | K.Ranged_Bow_Draw | 1.333 | 33 |
| A049 | Rig_Medium_CombatRanged.glb | K.Ranged_Bow_Draw_Up | 1.333 | 33 |
| A050 | UAL1_Standard.glb | U.Pistol_Reload | 1.667 | 41 |
| A051 | Rig_Medium_MovementBasic.glb | K.Jump_Full_Short | 1.167 | 29 |
| A052 | Rig_Medium_CombatRanged.glb | K.Ranged_2H_Reload | 1.600 | 39 |
| A053 | Rig_Medium_Tools.glb | K.Fishing_Cast | 1.933 | 47 |
| A054 | Rig_Medium_CombatRanged.glb | K.Ranged_1H_Reload | 1.167 | 29 |
| A055 | UAL1_Standard.glb | U.Spell_Simple_Shoot | 0.500 | 16 |
| A056 | Rig_Medium_CombatRanged.glb | K.Ranged_Magic_Shoot | 0.933 | 23 |
| A057 | UAL1_Standard.glb | U.Punch_Jab | 0.867 | 22 |
| A058 | UAL1_Standard.glb | U.Spell_Simple_Idle_Loop | 2.100 | 51 |
| A059 | Rig_Medium_CombatRanged.glb | K.Ranged_Magic_Raise | 2.100 | 51 |
| A060 | Rig_Medium_CombatRanged.glb | K.Ranged_Magic_Summon | 4.300 | 64 |
| A061 | UAL2_Standard.glb | V.Slide_Loop | 2.000 | 49 |
| A062 | UAL2_Standard.glb | V.OverhandThrow | 1.333 | 33 |
| A063 | UAL2_Standard.glb | V.Shield_OneShot | 0.833 | 21 |
| A064 | UAL1_Standard.glb | U.Spell_Simple_Exit | 0.433 | 16 |
| A065 | Rig_Medium_CombatRanged.glb | K.Ranged_Magic_Spellcasting | 0.667 | 17 |
| A066 | UAL1_Standard.glb | U.Spell_Simple_Enter | 0.533 | 16 |
| A067 | Rig_Medium_CombatRanged.glb | K.Ranged_Magic_Spellcasting_Long | 2.533 | 62 |
| A068 | Rig_Medium_CombatMelee.glb | K.Melee_Dualwield_Attack_Stab | 1.600 | 39 |
| A069 | UAL1_Standard.glb | U.Interact | 2.000 | 49 |
| A070 | UAL1_Standard.glb | U.Push_Loop | 2.667 | 64 |
| A071 | Rig_Medium_General.glb | K.Interact | 1.300 | 32 |
| A072 | Rig_Medium_Tools.glb | K.Fishing_Reeling | 1.600 | 39 |
| A073 | Rig_Medium_MovementBasic.glb | K.Walking_A | 1.067 | 27 |
| A074 | Rig_Medium_Tools.glb | K.Hammer | 4.333 | 64 |
| A075 | Rig_Medium_CombatMelee.glb | K.Melee_Dualwield_Attack_Slice | 1.167 | 29 |
| A076 | Rig_Medium_CombatMelee.glb | K.Melee_Block | 1.067 | 27 |
| A077 | Rig_Medium_Tools.glb | K.Pickaxe | 6.033 | 64 |
| A078 | Rig_Medium_General.glb | K.Hit_B | 0.867 | 22 |
| A079 | Rig_Medium_MovementBasic.glb | K.Running_A | 0.800 | 20 |
| A080 | Rig_Medium_MovementBasic.glb | K.Jump_Full_Long | 2.333 | 57 |
| A081 | UAL2_Standard.glb | V.NinjaJump_Start | 0.967 | 24 |
| A082 | UAL2_Standard.glb | V.Zombie_Scratch | 1.800 | 44 |
| A083 | UAL1_Standard.glb | U.Hit_Head | 0.433 | 16 |
| A084 | Rig_Medium_MovementAdvanced.glb | K.Crawling | 1.067 | 27 |
| A085 | UAL2_Standard.glb | V.Idle_Lantern_Loop | 2.500 | 61 |
| A086 | UAL1_Standard.glb | U.Idle_Torch_Loop | 1.267 | 31 |
| A087 | UAL1_Standard.glb + Rig_Medium_General.glb | U.Pistol_Aim_Up+K.Throw | 0.167 | 16 |
| A088 | UAL2_Standard.glb | V.Idle_Shield_Loop | 2.500 | 61 |
| A089 | Rig_Medium_Tools.glb | K.Fishing_Tug | 1.900 | 47 |
| A090 | UAL1_Standard.glb | U.Hit_Chest | 0.333 | 16 |
| A091 | UAL2_Standard.glb | V.Walk_Carry_Loop | 2.000 | 49 |
| A092 | UAL2_Standard.glb | V.Shield_Dash | 1.100 | 27 |
| A093 | Rig_Medium_CombatMelee.glb | K.Melee_1H_Attack_Stab | 1.600 | 39 |
| A094 | UAL1_Standard.glb | U.Fixing_Kneeling | 5.200 | 64 |
| A095 | UAL2_Standard.glb | V.Idle_Shield_Break | 1.067 | 27 |
| A096 | Rig_Medium_MovementBasic.glb | K.Jump_Land | 0.667 | 17 |
| A097 | UAL1_Standard.glb | U.Walk_Formal_Loop | 1.333 | 33 |
| A098 | Rig_Medium_CombatRanged.glb + Rig_Medium_CombatRanged.glb | K.Ranged_Bow_Idle+K.Ranged_Bow_Draw_Up | 1.567 | 39 |
| A099 | Rig_Medium_CombatMelee.glb | K.Melee_1H_Attack_Chop | 1.067 | 27 |
| A100 | UAL2_Standard.glb | V.NinjaJump_Land | 1.267 | 31 |
| A101 | UAL2_Standard.glb | V.Idle_FoldArms_Loop | 2.500 | 61 |
| A102 | Rig_Medium_Simulation.glb | K.Cheering | 1.667 | 41 |
| A103 | Rig_Medium_CombatMelee.glb | K.Melee_2H_Attack_Spinning | 0.667 | 17 |
| A104 | Rig_Medium_CombatMelee.glb | K.Melee_Dualwield_Attack_Chop | 1.267 | 31 |
| A105 | UAL2_Standard.glb | V.Sword_Regular_Combo | 3.000 | 64 |
| A106 | Rig_Medium_CombatMelee.glb | K.Melee_Unarmed_Attack_Kick | 0.933 | 23 |
| A107 | Rig_Medium_Simulation.glb | K.Sit_Floor_Down | 1.000 | 25 |
| A108 | UAL1_Standard.glb | U.Death01 | 2.400 | 59 |
